import { describe, expect, it } from 'vitest'
import type { VisitResponse } from '../../api/_lib/contract'
import { MAX_TRANSCRIPT_CHARS, numberedLines, tidyVisit } from '../../api/_lib/visit'
import { createSampleState } from '../state/sample'
import { TARGET_RATE } from '../voice/wav'
import { createChunker, type Chunk } from './chunker'
import { buildConsultation, existingMedicine, scheduleFor, toSummaryMedicine } from './notes'
import { isNoise, saysDoctorModeOff, scriptLang, sentences, spokenLanguages } from './text'

const BLOCK = 683 // about one 2048-sample block at 48 kHz, after downsampling to 16 kHz
const blockMs = (BLOCK / TARGET_RATE) * 1000

/** Feeds the chunker a script of loud (talk) and quiet stretches, in ms; returns the pieces it cut. */
function feed(script: [loud: boolean, ms: number][], opts?: Parameters<typeof createChunker>[0]) {
  const c = createChunker(opts)
  const out: Chunk[] = []
  for (let i = 0; i < 10; i++) c.push(new Float32Array(BLOCK), 0.003) // the room before anyone speaks
  for (const [loud, ms] of script) {
    for (let t = 0; t < ms; t += blockMs) {
      const piece = c.push(new Float32Array(BLOCK), loud ? 0.12 : 0.003)
      if (piece) out.push(piece)
    }
  }
  const last = c.flush()
  if (last) out.push(last)
  return out
}

describe('cutting a visit into pieces', () => {
  it('cuts at a pause once a piece is long enough, not before', () => {
    const pieces = feed([
      [true, 3000],
      [false, 1000], // pause too early: no cut
      [true, 4000],
      [false, 1000], // pause after 8 s: cut
      [true, 2000],
    ])
    expect(pieces).toHaveLength(2)
    expect(pieces.every((p) => p.speech)).toBe(true)
    expect(pieces[0].samples.length / TARGET_RATE).toBeGreaterThan(8)
  })

  it('never makes a piece longer than the limit, even without a pause', () => {
    const pieces = feed([[true, 60_000]])
    for (const p of pieces) expect(p.samples.length / TARGET_RATE).toBeLessThanOrEqual(25.1)
    expect(pieces.length).toBeGreaterThanOrEqual(3)
  })

  it('drops long silence before the talk and keeps the timing right', () => {
    const pieces = feed([
      [false, 30_000],
      [true, 7000],
      [false, 1000],
    ])
    expect(pieces).toHaveLength(1)
    expect(pieces[0].startS).toBeGreaterThan(29) // about one second of lead-in before the talk at 30 s
    expect(pieces[0].samples.length / TARGET_RATE).toBeLessThan(10)
  })

  it('sends nothing for a silent visit or a single cough', () => {
    expect(feed([[false, 40_000]])).toHaveLength(0)
    expect(
      feed([
        [false, 2000],
        [true, 120],
        [false, 5000],
      ]),
    ).toHaveLength(0)
  })
})

describe('visit text', () => {
  it('hears "doctor mode off" in three languages', () => {
    for (const said of ['Okay, doctor mode off.', 'Thank you, Doctor. Dr. Modoff.', 'doctor mod off please', 'Aashna doctor mode band karo', 'डॉक्टर मोड बंद करो', 'डॉक्टर मोड ऑफ़', 'டாக்டர் மோட் ஆஃப்', 'Please stop doctor mode'])
      expect(saysDoctorModeOff(said), said).toBe(true)
    for (const said of ['Doctor mode on', 'Dr. Modi is off today', 'The doctor said to take it off the list', 'doctor mode offers', 'डॉक्टर ने दवा बंद की']) expect(saysDoctorModeOff(said), said).toBe(false)
  })

  it('drops what Whisper makes up for silence', () => {
    expect(isNoise('Thank you.')).toBe(true)
    expect(isNoise(' धन्यवाद। ')).toBe(true)
    expect(isNoise('Thank you doctor, I will take it at night.')).toBe(false)
  })

  it('splits pieces into sentences with their times', () => {
    expect(sentences([{ t: 0, dur: 4, text: 'I am Dr. Rao. Sit down.' }]).map((x) => x.text)).toEqual(['I am Dr. Rao.', 'Sit down.'])
    const s = sentences([{ t: 10, dur: 10, text: 'BP 150 by 92 है। Telma continue करिए। ठीक है?' }])
    expect(s.map((x) => x.text)).toEqual(['BP 150 by 92 है।', 'Telma continue करिए।', 'ठीक है?'])
    expect(s[0].t).toBe(10)
    expect(s[2].t).toBeGreaterThan(s[1].t)
    expect(s[2].t).toBeLessThanOrEqual(20)
  })

  it('names the languages and the script', () => {
    expect(spokenLanguages(['BP थोड़ा high है'])).toEqual(['Hindi', 'English'])
    expect(scriptLang(['வணக்கம் டாக்டர்'])).toBe('ta')
    expect(scriptLang(['Hello'])).toBe('en')
  })
})

describe('notes', () => {
  const state = createSampleState(new Date(2026, 11, 5, 12, 0))

  it('turns times of day into reminder times', () => {
    expect(scheduleFor({ slots: ['night', 'morning'], food: 'after_food' })).toEqual([
      { time: '08:30', food: 'after_breakfast' },
      { time: '21:00', food: 'after_dinner' },
    ])
    expect(scheduleFor({ slots: ['morning'], food: 'empty_stomach' })).toEqual([{ time: '07:00', food: 'empty_stomach' }])
  })

  it('knows the medicines she already takes', () => {
    expect(existingMedicine('telma 40mg', state.medicines)?.id).toBe('telma')
    expect(existingMedicine('Amlodipine 5 mg', state.medicines)).toBeUndefined()
  })

  it('links an unchanged medicine to her reminder and offers a new one', () => {
    const base = { dose: '1 tablet', doseLocal: '1 गोली', when: 'Morning', food: 'after_food' as const, purpose: 'for BP', purposeLocal: 'बीपी के लिए', quote: '' }
    const same = toSummaryMedicine({ ...base, name: 'Telma 40', slots: ['morning'], change: 'continue' }, 'hi', state.medicines)
    expect(same.reminderId).toBe('telma')
    expect(same.schedule).toBeUndefined()
    const added = toSummaryMedicine({ ...base, name: 'Amlodipine 5 mg', slots: ['night'], change: 'new' }, 'hi', state.medicines)
    expect(added.reminderId).toBeUndefined()
    expect(added.schedule).toEqual([{ time: '21:00', food: 'after_dinner' }])
    expect(added.doseLocal).toEqual({ en: '1 tablet', hi: '1 गोली' })
    expect(added.verify).toBe(true)
  })

  it('keeps a visit whose notes failed, with its transcript', () => {
    const c = buildConsultation({ id: 'v1', startedAt: 1, durationS: 300, audio: { mime: 'audio/webm', bytes: 9 }, pieces: [{ t: 0, dur: 5, text: 'नमस्ते। बैठिए।' }] }, null, state, 'hi')
    expect(c.notesFailed).toBe(true)
    expect(c.transcript).toHaveLength(2)
    expect(c.doctor.name).toBe('Doctor')
    expect(c.audio?.bytes).toBe(9)
  })

  it('puts the notes for her in her language and the speakers on the lines', () => {
    const notes: VisitResponse = {
      doctor: { name: 'Dr. Mehta', speciality: 'General physician' },
      speakers: ['doctor', 'patient'],
      simple: 'All fine.',
      forHer: 'सब ठीक है।',
      medicines: [],
      instructions: [],
      followUp: null,
      warningSigns: [],
      ms: 1,
    }
    const c = buildConsultation({ id: 'v2', startedAt: 1, durationS: 60, audio: null, pieces: [{ t: 0, dur: 6, text: 'कैसी हैं? ठीक हूँ।' }] }, notes, state, 'hi')
    expect(c.summary.forHer).toEqual({ hi: 'सब ठीक है।' })
    expect(c.transcript.map((s) => s.speaker)).toEqual(['doctor', 'patient'])
    expect(c.notesFailed).toBeUndefined()
  })
})

describe('/api/visit', () => {
  it('numbers the lines and stops before the size limit', () => {
    const long = Array.from({ length: 400 }, (_, i) => ({ t: i * 5, text: 'डॉक्टर ने कहा कि रोज़ सुबह टहलिए और नमक कम खाइए।' }))
    const { text, count } = numberedLines(long)
    expect(text.startsWith('[0] (0:00) ')).toBe(true)
    expect(text.length).toBeLessThanOrEqual(MAX_TRANSCRIPT_CHARS)
    expect(count).toBeLessThan(400)
  })

  it('cleans the model answer and never trusts its shape', () => {
    const out = tidyVisit(
      {
        doctor: { name: ' Dr. Rao ', speciality: 7 },
        speakers: ['patient', 'nurse'],
        simple: 'BP high.',
        for_her: 'BP ज़्यादा है।',
        medicines: [
          { name: 'Amlodipine 5 mg', slots: ['night', 'night', 'noon'], food: 'after_food', change: 'new', dose: '1 tablet' },
          { name: '' },
          { name: 'Ecosprin', change: 'stop', slots: ['morning'] },
        ],
        follow_up: { when: '', note: 'x' },
      },
      2,
      3,
    )
    expect(out.doctor).toEqual({ name: 'Dr. Rao', speciality: '' })
    expect(out.speakers).toEqual(['patient', 'doctor', 'doctor'])
    expect(out.medicines).toHaveLength(2)
    expect(out.medicines[0].slots).toEqual(['night'])
    expect(out.medicines[1].slots).toEqual([])
    expect(out.followUp).toBeNull()
    expect(out.instructions).toEqual([])
  })
})
