/* The microphone. openMic() hands over raw samples (the "Hi Aashna" listener uses it). startRecording() records one
   spoken turn as a trimmed 16 kHz WAV and stops by itself when she stops talking (see vad.ts), or when stop() is
   called (she taps Aashna again). The microphone is released after every turn. */
import { audioContext, rms } from './audio'
import { createVad, type VadOptions } from './vad'
import { concat, downsample, encodeWav, speechSpan } from './wav'

export class MicError extends Error {
  reason: 'denied' | 'unavailable' | 'insecure'
  constructor(reason: MicError['reason']) {
    super(`microphone ${reason}`)
    this.reason = reason
  }
}

export interface Recording {
  /** Finish now; keeps what was said so far. */
  stop(): void
  /** Throw the recording away. */
  cancel(): void
  /** The audio, or null when nothing was said. */
  done: Promise<Blob | null>
}

/* A tiny audio worklet that hands the raw samples to the page in blocks of 2048 (about 43 ms at 48 kHz). */
const TAP = `class ApneTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(2048); this.n = 0 }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i]
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice(0)); this.n = 0 }
    }
    return true
  }
}
registerProcessor('apne-tap', ApneTap)`

let tapLoaded: Promise<void> | null = null
function loadTap(ac: AudioContext) {
  tapLoaded ??= ac.audioWorklet.addModule(URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })))
  return tapLoaded
}

export interface Mic {
  /** the microphone's sample rate */
  rate: number
  /** the microphone itself, for recording it whole as well (Doctor Mode keeps the visit's audio) */
  stream: MediaStream
  /** Let go of the microphone. */
  close(): void
}

/** Opens the microphone and hands over its raw samples, in blocks of 2048, until close(). */
export async function openMic(onBlock: (block: Float32Array) => void): Promise<Mic> {
  // Browsers only give the microphone to https pages (and localhost). A phone opening http://192.168.x.x gets none.
  if (!window.isSecureContext) throw new MicError('insecure')
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') throw new MicError('unavailable')
  const ac = audioContext()
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
  } catch (e) {
    throw new MicError((e as DOMException).name === 'NotAllowedError' || (e as DOMException).name === 'SecurityError' ? 'denied' : 'unavailable')
  }
  try {
    await loadTap(ac)
  } catch {
    stream.getTracks().forEach((t) => t.stop())
    throw new MicError('unavailable')
  }
  const source = ac.createMediaStreamSource(stream)
  const tap = new AudioWorkletNode(ac, 'apne-tap')
  const mute = ac.createGain()
  mute.gain.value = 0
  source.connect(tap)
  tap.connect(mute)
  mute.connect(ac.destination) // keeps the worklet running; silent
  tap.port.onmessage = (e: MessageEvent<Float32Array>) => onBlock(e.data)
  let open = true
  return {
    rate: ac.sampleRate,
    stream,
    close() {
      if (!open) return
      open = false
      tap.port.onmessage = null
      source.disconnect()
      tap.disconnect()
      mute.disconnect()
      stream.getTracks().forEach((t) => t.stop())
    },
  }
}

export async function startRecording(onLevel: (level: number) => void, options?: VadOptions): Promise<Recording> {
  const chunks: Float32Array[] = []
  const levels: number[] = []
  const vad = createVad(options)
  let samples = 0
  let rate = 48_000
  let mic: Mic | null = null
  let state: 'recording' | 'speech' | 'nothing' | 'manual' | 'cancelled' = 'recording'
  let resolveDone: (b: Blob | null) => void = () => {}
  const done = new Promise<Blob | null>((r) => (resolveDone = r))

  const finish = (how: Exclude<typeof state, 'recording'>) => {
    if (state !== 'recording') return
    state = how
    mic?.close()
    onLevel(0)
    resolveDone(how === 'cancelled' || how === 'nothing' ? null : wav(how))
  }

  const wav = (how: 'speech' | 'manual'): Blob | null => {
    if (!chunks.length) return null
    const chunkMs = (chunks[0].length / rate) * 1000
    const span = speechSpan(levels, vad.threshold, chunkMs)
    if (!span) {
      // She tapped "done" but nothing was loud enough: keep it only if it was long enough to be a quiet sentence.
      return how === 'manual' && samples / rate > 0.6 ? encodeWav(downsample(concat(chunks), rate)) : null
    }
    return encodeWav(downsample(concat(chunks.slice(span[0], span[1])), rate))
  }

  mic = await openMic((block) => {
    if (state !== 'recording') return
    chunks.push(block)
    samples += block.length
    const level = rms(block)
    levels.push(level)
    onLevel(Math.min(1, level * 9))
    const verdict = vad.push(level, (samples / rate) * 1000)
    if (verdict === 'done' || verdict === 'too_long') finish('speech')
    else if (verdict === 'no_speech') finish('nothing')
  })
  rate = mic.rate

  return {
    stop: () => finish('manual'),
    cancel: () => finish('cancelled'),
    done,
  }
}
