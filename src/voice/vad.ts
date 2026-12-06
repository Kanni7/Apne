/* Knows when she has finished speaking, from loudness alone. Older people pause longer mid-sentence, so the silence
   that ends a turn is generous (1.5 s). Pure and time-driven so it can be unit tested. */

export interface VadOptions {
  /** quiet time after speech that ends the turn */
  silenceMs?: number
  /** give up if nothing is said for this long */
  noSpeechMs?: number
  /** hard cap on one recording */
  maxMs?: number
  /** loud time needed before it counts as speech, so a cough or a tap does not */
  minSpeechMs?: number
}

export type VadVerdict = 'continue' | 'done' | 'no_speech' | 'too_long'

export function createVad({ silenceMs = 1500, noSpeechMs = 7000, maxMs = 20000, minSpeechMs = 250 }: VadOptions = {}) {
  const CALIBRATE_MS = 300
  let floor = Infinity
  let loudMs = 0
  let heard = false
  let lastLoud = 0
  let lastT = 0

  return {
    get heardSpeech() {
      return heard
    },
    /** The loudness that counts as speech, once the noise floor has been measured. */
    get threshold() {
      const quietFloor = Math.min(0.02, Math.max(0.002, Number.isFinite(floor) ? floor : 0.002))
      return Math.max(0.015, quietFloor * 2.5)
    },
    /** Feed one loudness reading taken `t` ms after the start. */
    push(level: number, t: number): VadVerdict {
      const dt = Math.max(0, t - lastT)
      lastT = t
      if (t < CALIBRATE_MS) {
        floor = Math.min(floor, level)
        return 'continue'
      }
      if (!Number.isFinite(floor)) floor = level
      const quietFloor = Math.min(0.02, Math.max(0.002, floor))
      const threshold = Math.max(0.015, quietFloor * 2.5)
      if (level > threshold) {
        loudMs += dt
        lastLoud = t
        if (loudMs >= minSpeechMs) heard = true
      } else if (!heard) {
        loudMs = Math.max(0, loudMs - dt / 2)
      }
      if (t >= maxMs) return heard ? 'too_long' : 'no_speech'
      if (heard && t - lastLoud >= silenceMs) return 'done'
      if (!heard && t >= noSpeechMs) return 'no_speech'
      return 'continue'
    },
  }
}
