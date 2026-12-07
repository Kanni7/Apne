import { describe, expect, it } from 'vitest'
import { DEFAULT_VOICE, VOICE_IDS, type ChatContext } from '../../api/_lib/contract'
import { buildSystemPrompt, tidyReply, toAction } from '../../api/_lib/prompt'
import { createSampleState } from '../state/sample'
import { AASHNA_LOOKS, LOOK_VOICE } from '../state/types'
import { buildChatContext, keytermsFor, slotToMark } from './context'
import { soundsLikeEmergency } from './emergency'
import { engines } from './engines'
import { translate } from '../i18n'
import { pickVoice, pitchFor, rankVoices, voicesForMan } from './phoneTts'
import { createVad } from './vad'
import { downsample, encodeWav, speechSpan } from './wav'

const at = (h: number, m = 0) => {
  const d = new Date(2026, 11, 6, h, m)
  return d
}

describe('chat context', () => {
  const now = at(10, 42)
  const state = createSampleState(now)
  const ctx = buildChatContext(state, 'hi', now)

  it('tells Aashna the next and missed doses in plain words', () => {
    expect(ctx.nextDose).toMatch(/Shelcal 500 at 2:00 PM/)
    expect(ctx.missedDoses).toEqual([])
    expect(ctx.addressAs).toBe('कमला जी')
    expect(ctx.contacts.map((c) => c.id)).toEqual(state.contacts.map((c) => c.id))
  })

  it('reports a missed dose later in the day', () => {
    const late = at(16, 0)
    const c = buildChatContext(createSampleState(late), 'en', late)
    expect(c.missedDoses.join()).toMatch(/Shelcal 500 at 2:00 PM/)
  })

  it('builds a prompt with respectful, feminine Hindi rules and the context', () => {
    const p = buildSystemPrompt('hi', ctx)
    expect(p).toContain('aap')
    expect(p).toContain('मैं सुन रही हूँ')
    expect(p).toContain('Shelcal 500')
    expect(p).toContain('Next medicine:')
  })

  it('speaks Hindi as a man when the family picked Beta or Karan', () => {
    const karan = buildChatContext({ ...state, settings: { ...state.settings, avatar: 'karan' } }, 'hi', now)
    expect(karan.companion).toEqual({ name: 'करण', man: true })
    const p = buildSystemPrompt('hi', karan)
    expect(p).toContain('You are करण')
    expect(p).toContain('मैं सुन रहा हूँ')
    expect(p).not.toContain('मैं सुन रही हूँ')
    expect(buildSystemPrompt('hi', { ...ctx, companion: undefined })).toContain('You are Aashna')
    expect(keytermsFor({ ...state, settings: { ...state.settings, avatar: 'beta' } }, 'hi')).toContain('बेटा')
  })

  it('gives the recogniser names to listen for, within Sarvam’s limit', () => {
    const terms = keytermsFor(state, 'hi')
    expect(terms).toContain('Telma 40')
    expect(terms).toContain('Priya')
    expect(terms.length).toBeLessThanOrEqual(50)
  })
})

describe('actions from the model are checked', () => {
  const ctx = { contacts: [{ id: 'priya', name: 'Priya', relation: 'daughter' }], medicines: [{ id: 'telma', name: 'Telma 40', purpose: '', doses: [] }] } as unknown as ChatContext

  it('accepts real targets', () => {
    expect(toAction({ type: 'call', target: 'priya' }, ctx)).toEqual({ type: 'call', contactId: 'priya' })
    expect(toAction({ type: 'mark_taken', target: 'telma' }, ctx)).toEqual({ type: 'mark_taken', medicineId: 'telma' })
    expect(toAction({ type: 'open', target: 'medicines' }, ctx)).toEqual({ type: 'open', screen: 'medicines' })
    expect(toAction({ type: 'doctor_mode', target: 'on' }, ctx)).toEqual({ type: 'doctor_mode', on: true })
    expect(toAction({ type: 'set_language', target: 'ta' }, ctx)).toEqual({ type: 'set_language', lang: 'ta' })
    expect(toAction({ type: 'sos', target: null }, ctx)).toEqual({ type: 'sos' })
  })

  it('drops invented or malformed ones', () => {
    expect(toAction({ type: 'call', target: 'rahul' }, ctx)).toBeNull()
    expect(toAction({ type: 'mark_taken', target: 'aspirin' }, ctx)).toBeNull()
    expect(toAction({ type: 'open', target: 'bank' }, ctx)).toBeNull()
    expect(toAction({ type: 'set_language', target: 'fr' }, ctx)).toBeNull()
    expect(toAction({ type: 'delete_all' }, ctx)).toBeNull()
    expect(toAction(null, ctx)).toBeNull()
    expect(toAction('sos', ctx)).toBeNull()
  })

  it('cleans what will be spoken', () => {
    expect(tidyReply('**Hello** 😊  ji\n')).toBe('Hello ji')
    expect(tidyReply('a '.repeat(300)).length).toBeLessThanOrEqual(401)
  })
})

describe('marking a dose from speech', () => {
  it('picks the open dose closest to now', () => {
    const evening = at(20, 40)
    const s = createSampleState(evening)
    expect(slotToMark(s, 'metformin', evening)).toBe('20:30')
  })
  it('returns nothing when all doses of it are taken', () => {
    const now = at(10, 0)
    const s = createSampleState(now)
    expect(slotToMark(s, 'telma', now)).toBeNull()
  })
})

describe('emergency words', () => {
  it.each([
    'मेरे सीने में बहुत दर्द हो रहा है',
    'मैं गिर गई हूँ, बचाओ',
    'सांस नहीं आ रही',
    'I have fallen and I cannot get up',
    'chest pain',
    'நான் கீழே விழுந்தேன்',
    'நெஞ்சு வலிக்குது',
    'Main gir gayi hoon, bachao',
    'seene mein bahut dard ho raha hai',
  ])('“%s” starts Help', (text) => expect(soundsLikeEmergency(text)).toBe(true))

  it.each(['मेरी अगली दवा कौन सी है?', 'Priya ko phone lagao', 'Méri aagli dal konnsi hai?', 'pair mein thoda dard hai', 'help me find the TV remote', 'அடுத்த மாத்திரை எப்போ?', 'the price has fallen'])(
    '“%s” does not',
    (text) => expect(soundsLikeEmergency(text)).toBe(false),
  )
})

describe('end-of-speech detection', () => {
  const feed = (levels: [number, number][], opts?: Parameters<typeof createVad>[0]) => {
    const vad = createVad(opts)
    let verdict = 'continue'
    for (let t = 0; t <= 25_000 && verdict === 'continue'; t += 50) {
      const lvl = levels.find(([until]) => t < until)?.[1] ?? 0.003
      verdict = vad.push(lvl, t)
      if (verdict !== 'continue') return { verdict, t }
    }
    return { verdict, t: -1 }
  }

  it('ends 1.5 s after she stops talking', () => {
    const r = feed([[500, 0.003], [3000, 0.08]])
    expect(r.verdict).toBe('done')
    expect(r.t).toBeGreaterThanOrEqual(4450)
    expect(r.t).toBeLessThanOrEqual(4600)
  })

  it('waits through a short pause mid-sentence', () => {
    const r = feed([[500, 0.003], [2000, 0.08], [3000, 0.003], [4000, 0.08]])
    expect(r.verdict).toBe('done')
    expect(r.t).toBeGreaterThan(5400)
  })

  it('gives up when nothing is said', () => {
    expect(feed([]).verdict).toBe('no_speech')
  })

  it('ignores a short knock', () => {
    expect(feed([[500, 0.003], [600, 0.3]]).verdict).toBe('no_speech')
  })

  it('stops a very long turn', () => {
    expect(feed([[500, 0.003], [30_000, 0.08]]).verdict).toBe('too_long')
  })
})

describe('Free and Premium', () => {
  const base = { avatar: 'braid' as const, elderLang: 'hi' as const, textScale: 1 as const }
  it('free: the browser listens and the phone speaks', () => {
    expect(engines({ ...base, premium: false }, true)).toEqual({ listen: 'browser', speak: 'phone' })
  })
  it('free without browser recognition: free Groq Whisper listens', () => {
    expect(engines({ ...base, premium: false }, false)).toEqual({ listen: 'whisper', speak: 'phone' })
  })
  it('Premium: always Sarvam, for listening and speaking', () => {
    expect(engines({ ...base, premium: true }, true)).toEqual({ listen: 'sarvam', speak: 'sarvam' })
  })
  it('gives every picture a Sarvam voice of its own, a man’s for each man', () => {
    expect(new Set(AASHNA_LOOKS.map((l) => LOOK_VOICE[l])).size).toBe(AASHNA_LOOKS.length)
    for (const l of AASHNA_LOOKS) expect(VOICE_IDS).toContain(LOOK_VOICE[l])
    expect([LOOK_VOICE.beta, LOOK_VOICE.karan]).toEqual(['shubh', 'ratan'])
    expect(LOOK_VOICE.braid).toBe(DEFAULT_VOICE)
  })
})

describe('choosing the phone voice', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService })
  it('prefers the Indian, on-phone, female voice', () => {
    const voices = [v('Google US English', 'en-US', false), v('English India', 'en-IN'), v('Microsoft Heera', 'en-IN'), v('Hindi India', 'hi_IN'), v('Tamil India', 'ta-IN')]
    expect(pickVoice(voices, 'en')?.name).toBe('Microsoft Heera')
    expect(pickVoice(voices, 'hi')?.name).toBe('Hindi India')
    expect(pickVoice(voices, 'ta')?.name).toBe('Tamil India')
  })
  it('says so when the language is missing', () => {
    // Edge, with its natural voices named in their own script: the women, not the men
    const edge = [v('Microsoft मधुर Online (Natural) - Hindi (India)', 'hi-IN', false), v('Microsoft स्वरा Online (Natural) - Hindi (India)', 'hi-IN', false), v('Microsoft வள்ளுவர் Online (Natural) - Tamil (India)', 'ta-IN', false), v('Microsoft பல்லவி Online (Natural) - Tamil (India)', 'ta-IN', false)]
    expect(pickVoice(edge, 'hi')?.name).toContain('स्वरा')
    expect(pickVoice(edge, 'ta')?.name).toContain('பல்லவி')
    expect(pickVoice([v('English India', 'en-IN')], 'ta')).toBeNull()
  })
})

describe('a man’s phone voice for Beta and Karan', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService })
  const edge = [v('Microsoft मधुर Online (Natural) - Hindi (India)', 'hi-IN', false), v('Microsoft स्वरा Online (Natural) - Hindi (India)', 'hi-IN', false), v('Microsoft வள்ளுவர் Online (Natural) - Tamil (India)', 'ta-IN', false), v('Microsoft பல்லவி Online (Natural) - Tamil (India)', 'ta-IN', false), v('Microsoft Hemant - Hindi (India)', 'hi-IN')]
  it('prefers the men', () => {
    expect(pickVoice(edge, 'hi', true)?.name).toMatch(/Hemant|मधुर/)
    expect(pickVoice(edge, 'ta', true)?.name).toContain('வள்ளுவர்')
    expect(rankVoices(edge, 'hi', true).at(-1)?.name).toContain('स्वरा')
  })
  it('gives Karan the second man’s voice, so the two sound different', () => {
    const ranked = rankVoices(edge, 'hi', true)
    expect(voicesForMan(ranked, 'beta')[0]).toBe(ranked[0])
    expect(voicesForMan(ranked, 'karan')[0]).toBe(ranked[1])
    // Only one man's voice in Tamil: both use it
    const tamil = rankVoices(edge, 'ta', true)
    expect(voicesForMan(tamil, 'karan')[0].name).toContain('வள்ளுவர்')
  })
  it('speaks lower where the phone has no man’s voice', () => {
    expect(pitchFor('braid', null)).toBeGreaterThan(1)
    expect(pitchFor('beta', v('Microsoft Hemant - Hindi (India)', 'hi-IN'))).toBe(1)
    expect(pitchFor('beta', v('Hindi India', 'hi-IN'))).toBeLessThan(1)
    expect(pitchFor('karan', v('Hindi India', 'hi-IN'))).toBeLessThan(pitchFor('beta', v('Hindi India', 'hi-IN')))
  })
  it('says his own Hindi lines as a man', () => {
    expect(translate('hi', 'listening', undefined, true)).toBe('मैं सुन रहा हूँ…')
    expect(translate('hi', 'listening')).toBe('मैं सुन रही हूँ…')
    expect(translate('en', 'listening', undefined, true)).toBe("I'm listening…")
  })
})

describe('trimmed WAV for paid speech-to-text', () => {
  it('keeps only the speech, with a little air around it', () => {
    const levels = [0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.08, 0.09, 0.07, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003, 0.003]
    // 50 ms chunks: speech is chunks 10–12; 350 ms before = 7 chunks, 450 ms after = 9 chunks
    expect(speechSpan(levels, 0.015, 50)).toEqual([3, 22])
    expect(speechSpan(levels.map(() => 0.003), 0.015, 50)).toBeNull()
  })
  it('downsamples 48 kHz to 16 kHz', () => {
    const one = new Float32Array(48_000).fill(0.5)
    const out = downsample(one, 48_000)
    expect(out.length).toBe(16_000)
    expect(out[100]).toBeCloseTo(0.5)
  })
  it('writes a valid 16-bit mono WAV header', async () => {
    const blob = encodeWav(new Float32Array(16_000))
    expect(blob.type).toBe('audio/wav')
    expect(blob.size).toBe(44 + 32_000)
    const head = new DataView(await blob.slice(0, 44).arrayBuffer())
    expect(String.fromCharCode(head.getUint8(0), head.getUint8(1), head.getUint8(2), head.getUint8(3))).toBe('RIFF')
    expect(head.getUint32(24, true)).toBe(16_000)
    expect(head.getUint16(34, true)).toBe(16)
  })
})
