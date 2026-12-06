/* Turning captured microphone samples into a small WAV: cut the silence before and after her sentence (paid
   speech-to-text is billed per second), drop to 16 kHz mono (all speech recognisers need), 16-bit PCM. Pure. */

export const TARGET_RATE = 16_000

/** Indices [from, to) of the chunks to keep: the loud part plus a little air on each side. */
export function speechSpan(levels: number[], threshold: number, chunkMs: number, padBeforeMs = 350, padAfterMs = 450): [number, number] | null {
  const first = levels.findIndex((l) => l > threshold)
  if (first < 0) return null
  let last = first
  for (let i = levels.length - 1; i > first; i--)
    if (levels[i] > threshold) {
      last = i
      break
    }
  const from = Math.max(0, first - Math.ceil(padBeforeMs / chunkMs))
  const to = Math.min(levels.length, last + 1 + Math.ceil(padAfterMs / chunkMs))
  return [from, to]
}

/** Box-filter downsampling: averaging each window also removes most of what would alias. */
export function downsample(input: Float32Array, fromRate: number, toRate = TARGET_RATE): Float32Array {
  if (fromRate === toRate) return input
  const ratio = fromRate / toRate
  const out = new Float32Array(Math.floor(input.length / ratio))
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(input.length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j]
    out[i] = end > start ? sum / (end - start) : 0
  }
  return out
}

/** Downsampling for a stream that arrives in blocks: keeps the leftover samples, and the exact (fractional) place
    where the next output sample starts, so the timing never drifts. */
export function createResampler(fromRate: number, toRate = TARGET_RATE) {
  const ratio = fromRate / toRate
  let carry = new Float32Array(0)
  let pos = 0
  return (block: Float32Array): Float32Array => {
    if (ratio === 1) return block
    const input = new Float32Array(carry.length + block.length)
    input.set(carry)
    input.set(block, carry.length)
    const out = new Float32Array(Math.max(0, Math.floor((input.length - pos) / ratio) + 1))
    let n = 0
    while (pos + ratio <= input.length) {
      const start = Math.floor(pos)
      const end = Math.floor(pos + ratio)
      let sum = 0
      for (let j = start; j < end; j++) sum += input[j]
      out[n++] = end > start ? sum / (end - start) : 0
      pos += ratio
    }
    const used = Math.floor(pos)
    carry = input.slice(used)
    pos -= used
    return out.subarray(0, n)
  }
}

/** The samples of a WAV made by encodeWav (16-bit mono). */
export async function wavSamples(wav: Blob): Promise<Float32Array> {
  const v = new DataView(await wav.arrayBuffer())
  const out = new Float32Array((v.byteLength - 44) / 2)
  for (let i = 0; i < out.length; i++) out[i] = v.getInt16(44 + i * 2, true) / 32768
  return out
}

export function encodeWav(samples: Float32Array, rate = TARGET_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buffer)
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  text(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export function concat(chunks: Float32Array[]): Float32Array {
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0))
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}
