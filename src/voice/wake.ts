/* The microphone side of "Hi Aashna". While hands-free is on and the app is open, the microphone is listened to on
   the phone itself (wakeword.ts); nothing is sent anywhere. When she calls Aashna, a soft chime plays and the
   recording carries on: her call and what she says next (in one breath or after a pause) become one turn, as a
   trimmed 16 kHz WAV. Her call is kept in it so the speech service can confirm Aashna's name was really said. */
import { audioContext, rms } from './audio'
import { openMic, type Mic, type Recording } from './recorder'
import { createResampler, encodeWav, TARGET_RATE } from './wav'
import { createFeatures, createLoudness, createSpotter, frameEnd, type WakeHit, type WakeModel } from './wakeword'

const HOP = 160 // samples per frame (10 ms)
const KEEP = 6 * TARGET_RATE // sound kept while waiting, so her call can go into the turn
const ms = (n: number) => Math.round((n / 1000) * TARGET_RATE) // milliseconds → samples

/** After her call: how long to wait for her to start, the quiet that ends her sentence, and the longest turn. */
const WAIT_FRAMES = 500 // 5 s
const SILENCE_FRAMES = 150 // 1.5 s, as in a tapped turn (see vad.ts)
const MAX_FRAMES = 1500 // 15 s
const SPEECH_FRAMES = 20 // 0.2 s of speech before it counts (a cough or the chime does not)

export interface WakeListener {
  /** Stop listening. A turn already being recorded finishes first. */
  stop(): void
}

export interface WakeHandlers {
  /** She called Aashna: the recording of her call and what she says next. */
  onCall(call: Recording): void
  /** loudness while that recording runs, 0..1 */
  onLevel(level: number): void
}

/** A short rising two-note chime: "I heard you, go on". */
export function chime() {
  const ac = audioContext()
  if (ac.state !== 'running') return
  const t0 = ac.currentTime
  for (const [freq, at] of [
    [880, 0],
    [1320, 0.09],
  ]) {
    const osc = ac.createOscillator()
    const env = ac.createGain()
    osc.frequency.value = freq
    env.gain.setValueAtTime(0, t0 + at)
    env.gain.linearRampToValueAtTime(0.14, t0 + at + 0.015)
    env.gain.exponentialRampToValueAtTime(0.001, t0 + at + 0.09)
    osc.connect(env)
    env.connect(ac.destination)
    osc.start(t0 + at)
    osc.stop(t0 + at + 0.1)
  }
}

export async function listenForName(model: WakeModel, h: WakeHandlers): Promise<WakeListener> {
  const resample = createResampler(audioContext().sampleRate)
  const features = createFeatures()
  const loud = createLoudness()
  const RING = 256
  const loudRing = new Uint8Array(RING) // which recent frames were speech
  let spotter = createSpotter(model)
  let spotterFrom = 0 // the frame number where this spotter started
  let frame = -1 // frame number of the newest frame, from the start of listening
  // Sound since listening began (only the last few seconds while waiting): chunks and where the first one starts.
  const kept: Float32Array[] = []
  let keptFrom = 0
  let total = 0
  let capture: ReturnType<typeof startCapture> | null = null
  let stopped = false
  let mic: Mic | null = null

  const slice = (from: number, to: number): Float32Array => {
    const out = new Float32Array(Math.max(0, to - from))
    let at = keptFrom
    for (const c of kept) {
      const a = Math.max(from, at)
      const b = Math.min(to, at + c.length)
      if (b > a) out.set(c.subarray(a - at, b - at), a - from)
      at += c.length
    }
    return out
  }

  function startCapture(hit: WakeHit) {
    const callFrom = Math.max(keptFrom, (spotterFrom + hit.start) * HOP - ms(150))
    const callTo = frameEnd(spotterFrom + hit.end) + ms(100)
    const after = spotterFrom + hit.end // her words count from here
    let speech = 0
    let first = -1
    let last = -1
    let resolve: (b: Blob | null) => void = () => {}
    const done = new Promise<Blob | null>((r) => (resolve = r))
    let finished = false

    const finish = (keep: boolean) => {
      if (finished) return
      finished = true
      capture = null
      h.onLevel(0)
      let wav: Blob | null = null
      if (keep && first >= 0) {
        const from = Math.max(callFrom, first * HOP - ms(350))
        const to = Math.min(total, frameEnd(last) + ms(450))
        // Said in one breath: one piece. After a pause: her call, a short gap, then her words (the silence between
        // is not sent, so it is not paid for or misheard).
        if (from - callTo < ms(800)) wav = encodeWav(slice(callFrom, to))
        else {
          const call = slice(callFrom, callTo)
          const words = slice(from, to)
          const joined = new Float32Array(call.length + ms(250) + words.length)
          joined.set(call)
          joined.set(words, call.length + ms(250))
          wav = encodeWav(joined)
        }
      }
      resolve(wav)
      if (stopped) mic?.close()
      else {
        // Listen afresh: the frames heard during the turn were not given to the old spotter.
        spotter = createSpotter(model)
        spotterFrom = frame + 1
        trim()
      }
    }

    return {
      frame(k: number, isLoud: boolean) {
        if (k <= after) return
        if (isLoud) {
          speech++
          if (first < 0) first = k
          last = k
        }
        const heard = speech >= SPEECH_FRAMES
        if (heard && k - last >= SILENCE_FRAMES) finish(true)
        else if (!heard && k - after >= WAIT_FRAMES) finish(false)
        else if (k - after >= MAX_FRAMES) finish(heard)
      },
      recording: {
        stop: () => finish(speech > 0),
        cancel: () => finish(false),
        done,
      } satisfies Recording,
    }
  }

  const trim = () => {
    while (kept.length > 1 && total - keptFrom - kept[0].length >= KEEP) keptFrom += kept.shift()!.length
  }

  mic = await openMic((block) => {
    const s = resample(block)
    kept.push(s)
    total += s.length
    if (capture) h.onLevel(Math.min(1, rms(block) * 9))
    else trim()
    for (const f of features.push(s)) {
      frame++
      const isLoud = loud(f.energy)
      loudRing[frame % RING] = isLoud ? 1 : 0
      if (capture) {
        capture.frame(frame, isLoud)
        continue
      }
      if (stopped) continue
      const hit = spotter.push(f)
      if (!hit) continue
      chime()
      capture = startCapture(hit)
      // The match is confirmed a moment after she finishes the call; whatever she said in that moment is hers too.
      for (let k = spotterFrom + hit.end + 1; k <= frame && capture; k++) capture.frame(k, loudRing[k % RING] === 1)
      if (capture) h.onCall(capture.recording)
    }
  })

  return {
    stop() {
      if (stopped) return
      stopped = true
      if (!capture) mic?.close()
    },
  }
}
