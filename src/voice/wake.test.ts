import { describe, expect, it } from 'vitest'
import { AASHNA_LOOKS, AVATAR_NAMES } from '../state/types'
import { callsCompanion } from './name'
import { createResampler } from './wav'
import { checkSample, closeness, createSpotter, enrol, featuresOf, type WakeModel } from './wakeword'

/* A tiny speech synthesiser, so the wake word can be tested without recordings: vowels are harmonics of a voice
   shaped by three formants, "h" and "sh" are hiss in a band, "n" is a quiet nasal. */
const RATE = 16_000
let seed = 1
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1

type Seg = { ms: number; formants?: [number, number, number]; hiss?: [number, number]; amp?: number }
function say(segs: Seg[], { tempo = 1, f0 = 125, gain = 0.3 } = {}): Float32Array {
  const parts = segs.map((sg) => {
    const n = Math.round((sg.ms * tempo * RATE) / 1000)
    const out = new Float32Array(n)
    if (sg.formants) {
      for (let h = 1; h * f0 < 7000; h++) {
        const f = h * f0
        const a = sg.formants.reduce((sum, F, i) => sum + 1 / (1 + ((f - F) / (60 + 30 * i)) ** 2), 0) / Math.sqrt(h)
        const phase = rnd() * Math.PI
        for (let i = 0; i < n; i++) out[i] += a * Math.sin((2 * Math.PI * f * i) / RATE + phase)
      }
    } else if (sg.hiss) {
      for (let k = 0; k < 40; k++) {
        const f = sg.hiss[0] + (k / 40) * (sg.hiss[1] - sg.hiss[0])
        const phase = rnd() * Math.PI
        for (let i = 0; i < n; i++) out[i] += Math.sin((2 * Math.PI * f * i) / RATE + phase)
      }
    }
    let peak = 1e-9
    for (const v of out) peak = Math.max(peak, Math.abs(v))
    const fade = Math.min(n / 2, 128)
    for (let i = 0; i < n; i++) out[i] = (out[i] / peak) * (sg.amp ?? 1) * Math.min(1, i / fade, (n - 1 - i) / fade)
    return out
  })
  const all = new Float32Array(parts.reduce((s, p) => s + p.length, 0))
  let at = 0
  for (const p of parts) {
    all.set(p, at)
    at += p.length
  }
  return all.map((v) => v * gain)
}

const h: Seg = { ms: 60, hiss: [400, 3000], amp: 0.15 }
const ai: Seg[] = [{ ms: 110, formants: [750, 1200, 2500] }, { ms: 90, formants: [300, 2300, 3000] }]
const HI_AASHNA: Seg[] = [h, ...ai, { ms: 150, formants: [750, 1150, 2450] }, { ms: 110, hiss: [2000, 5000], amp: 0.35 }, { ms: 70, formants: [280, 1100, 2400], amp: 0.4 }, { ms: 150, formants: [700, 1200, 2500] }]
const HI_PRIYA: Seg[] = [h, ...ai, { ms: 40, amp: 0 }, { ms: 60, formants: [450, 1300, 2500] }, { ms: 110, formants: [300, 2300, 3000] }, { ms: 60, formants: [300, 2100, 2900] }, { ms: 150, formants: [700, 1200, 2500] }]
const OH_NO: Seg[] = [{ ms: 180, formants: [500, 900, 2400] }, { ms: 70, formants: [280, 1100, 2400], amp: 0.4 }, { ms: 200, formants: [500, 900, 2400] }]

/** A word with room noise before and after, as the microphone would hear it. */
function inRoom(word: Float32Array, noise = 0.002, before = 0.5, after = 0.8) {
  const pre = Math.round(before * RATE)
  const out = new Float32Array(pre + word.length + Math.round(after * RATE))
  for (let i = 0; i < out.length; i++) out[i] = (i >= pre && i < pre + word.length ? word[i - pre] : 0) + rnd() * noise
  return out
}

function teach(): WakeModel {
  const r = enrol([
    featuresOf(inRoom(say(HI_AASHNA, { tempo: 1, f0: 125 }), 0.002, 0.4, 0.4)),
    featuresOf(inRoom(say(HI_AASHNA, { tempo: 0.92, f0: 120 }), 0.002, 0.4, 0.4)),
    featuresOf(inRoom(say(HI_AASHNA, { tempo: 1.08, f0: 131 }), 0.002, 0.4, 0.4)),
  ])
  if (!r.ok) throw new Error(`enrolment failed: ${r.reason}`)
  return r.model
}

const hits = (model: WakeModel, audio: Float32Array) => {
  const s = createSpotter(model)
  return featuresOf(audio)
    .map((f) => s.push(f))
    .filter((x) => x !== null)
}

describe('"Hi Aashna" on the phone', () => {
  const model = teach()

  it('learns her voice from three samples', () => {
    expect(model.templates).toHaveLength(3)
    expect(model.threshold).toBeGreaterThan(0)
  })

  it('wakes once when she calls, said a little faster or slower', () => {
    for (const tempo of [0.85, 1.15]) {
      const found = hits(model, inRoom(say(HI_AASHNA, { tempo, f0: 127 })))
      expect(found).toHaveLength(1)
      // the call ends about where the word ends (0.5 s of room noise first)
      const end = found[0]!.end * 0.01
      expect(end).toBeGreaterThan(0.5 + 0.6 * tempo)
      expect(end).toBeLessThan(0.5 + 0.85 * tempo)
    }
  })

  it('still wakes when she speaks softer than when she taught it, or the room is noisier', () => {
    expect(hits(model, inRoom(say(HI_AASHNA, { gain: 0.1 })))).toHaveLength(1) // about 10 dB softer
    expect(hits(model, inRoom(say(HI_AASHNA), 0.01))).toHaveLength(1)
    expect(hits(model, inRoom(say(HI_PRIYA), 0.01))).toHaveLength(0)
  })

  it('does not wake for other words', () => {
    expect(hits(model, inRoom(say(HI_PRIYA)))).toHaveLength(0)
    expect(hits(model, inRoom(say(OH_NO)))).toHaveLength(0)
    expect(closeness(model, featuresOf(inRoom(say(HI_PRIYA))))).toBeGreaterThan(1)
  })

  it('asks again for a sample that is too short or unlike the others', () => {
    const good = featuresOf(inRoom(say(HI_AASHNA), 0.002, 0.4, 0.4))
    const silent = featuresOf(inRoom(new Float32Array(8000), 0.002, 0.4, 0.4))
    expect(enrol([good, silent, good])).toMatchObject({ ok: false, reason: 'short', which: 1 })
    const odd = enrol([good, featuresOf(inRoom(say(HI_AASHNA, { tempo: 1.05 }), 0.002, 0.4, 0.4)), featuresOf(inRoom(say(OH_NO), 0.002, 0.4, 0.4))])
    expect(odd).toMatchObject({ ok: false, reason: 'different', which: 2 })
    expect(checkSample(featuresOf(inRoom(say([...HI_AASHNA, ...HI_PRIYA, ...HI_AASHNA, ...OH_NO]), 0.002)))).toBe('long')
  })
})

describe('her name in what the speech service heard', () => {
  it('finds Aashna however it was spelled', () => {
    for (const t of ['Hi Aashna, call Priya.', 'hi ashna', 'Hey Asna what time is it', 'Hiashna', 'हाय आशना, मेरी दवा कब है?', 'आश्ना', 'ஹாய் ஆஷ்னா', 'ஆஷனா, மாத்திரை'])
      expect(callsCompanion(t, 'braid'), t).toBe(true)
  })
  it('recognises only the addressed avatar across languages', () => {
    for (const look of AASHNA_LOOKS) {
      const names = AVATAR_NAMES[look]
      for (const phrase of [`Hi ${names.en}`, `हाय ${names.hi}`, `ஹாய் ${names.ta}`]) {
        expect(callsCompanion(phrase, look), phrase).toBe(true)
        for (const other of AASHNA_LOOKS.filter(item => item !== look)) {
          expect(callsCompanion(phrase + ', call ' + AVATAR_NAMES[other].en, other)).toBe(false)
        }
      }
    }
    expect(callsCompanion('banana', 'bun')).toBe(false)
  })
  it('does not find it where it is not', () => {
    for (const t of ['Hi Priya', 'What is the time now?', 'नमस्ते प्रिया जी', 'வணக்கம் அம்மா', 'Good morning, how are you?'])
      expect(callsCompanion(t, 'braid'), t).toBe(false)
  })
})

describe('resampling a stream', () => {
  it('turns 48 kHz blocks into 16 kHz without losing time', () => {
    const r = createResampler(48_000)
    let n = 0
    for (let i = 0; i < 100; i++) n += r(new Float32Array(2048).fill(0.5)).length
    expect(Math.abs(n - (100 * 2048) / 3)).toBeLessThanOrEqual(1)
  })
  it('handles 44.1 kHz too', () => {
    const r = createResampler(44_100)
    let n = 0
    for (let i = 0; i < 100; i++) n += r(new Float32Array(2048)).length
    expect(Math.abs(n - (100 * 2048 * 16_000) / 44_100)).toBeLessThanOrEqual(1)
  })
})
