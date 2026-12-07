/* Cuts a long recording into short pieces that can be turned into text while the visit goes on. A piece ends at a
   pause in the talk (so no word is cut in half) once it is long enough, or at the latest after maxMs, because Sarvam
   takes at most 30 seconds per request. Silence before the talk starts is dropped, since speech-to-text is paid per
   second. Short pieces also mean "Doctor mode off" is heard a few seconds after she says it. Pure, for tests. */
import { TARGET_RATE } from '../voice/wav'

export interface Chunk {
  /** seconds from the start of the visit */
  startS: number
  /** 16 kHz mono */
  samples: Float32Array
  /** false when nobody spoke in it: not worth sending */
  speech: boolean
}

export interface ChunkerOptions {
  /** shortest piece that is cut at a pause */
  minMs?: number
  /** longest piece */
  maxMs?: number
  /** quiet time that counts as a pause */
  pauseMs?: number
  /** loud time in a piece that counts as speech */
  minSpeechMs?: number
}

export function createChunker({ minMs = 6000, maxMs = 25000, pauseMs = 700, minSpeechMs = 300 }: ChunkerOptions = {}) {
  const rate = TARGET_RATE
  let blocks: Float32Array[] = []
  let samples = 0
  /** samples before this piece */
  let offset = 0
  let floor = Infinity
  let quietMs = 0
  let loudMs = 0

  const ms = (n: number) => (n / rate) * 1000
  const threshold = () => Math.max(0.015, Math.min(0.02, Math.max(0.002, Number.isFinite(floor) ? floor : 0.002)) * 2.5)

  const cut = (): Chunk => {
    const out = new Float32Array(samples)
    let at = 0
    for (const b of blocks) {
      out.set(b, at)
      at += b.length
    }
    const chunk = { startS: offset / rate, samples: out, speech: loudMs >= minSpeechMs }
    offset += samples
    blocks = []
    samples = 0
    quietMs = 0
    loudMs = 0
    return chunk
  }

  return {
    /** The loudness that counts as talk, from the quietest the room has been. */
    get threshold() {
      return threshold()
    },

    /** One block of 16 kHz samples and its loudness. Returns a finished piece, or null. */
    push(block: Float32Array, level: number): Chunk | null {
      if (!block.length) return null
      const dt = ms(block.length)
      // The room's quietest level, slowly forgetting it so a fan switched on later does not count as talk.
      floor = Number.isFinite(floor) ? (level < floor ? level : floor + (level - floor) * 0.002) : level
      const loud = level > threshold()
      if (loud) {
        loudMs += dt
        quietMs = 0
      } else quietMs += dt
      blocks.push(block)
      samples += block.length

      // Nobody has spoken yet in this piece: keep only the last second, as a lead-in.
      if (loudMs < minSpeechMs) {
        while (blocks.length > 1 && ms(samples - blocks[0].length) >= 1000) {
          samples -= blocks[0].length
          offset += blocks[0].length
          blocks.shift()
        }
        // a cough or a door is not talk: loud time fades away again in the quiet
        if (!loud) loudMs = Math.max(0, loudMs - dt / 2)
        return null
      }
      const len = ms(samples)
      if ((len >= minMs && quietMs >= pauseMs) || len >= maxMs) return cut()
      return null
    },

    /** The last piece, when the recording stops. */
    flush(): Chunk | null {
      if (!samples) return null
      const c = cut()
      return c.speech ? c : null
    },
  }
}
