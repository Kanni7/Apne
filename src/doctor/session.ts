/* Recording one doctor's visit. Two things happen to the microphone at once:
   - the whole visit is recorded as one small compressed file (Opus, about 1.5 MB for 10 minutes), for the family;
   - it is cut into short pieces at pauses (chunker.ts), and each piece is turned into text as the visit goes on,
     one at a time: Groq Whisper on Free (free of charge), Sarvam on Premium. So the notes are ready moments after
     the visit ends, and "Doctor mode off" is heard a few seconds after she says it. */
import type { Lang, SttEngine } from '../../api/_lib/contract'
import { audioContext, rms } from '../voice/audio'
import { ApiFailure, transcribe } from '../voice/client'
import { openMic, type Mic } from '../voice/recorder'
import { createResampler, encodeWav, TARGET_RATE } from '../voice/wav'
import { createChunker, type Chunk } from './chunker'
import { isNoise, saysDoctorModeOff, type Piece } from './text'

/** A visit longer than this stops by itself. */
export const MAX_VISIT_MS = 45 * 60_000

export interface VisitCallbacks {
  /** A piece of the visit was written down. */
  onPiece(piece: Piece): void
  /** She said "Doctor mode off". */
  onOff(): void
  /** A piece could not be written down (no internet, service busy). The recording itself is safe. */
  onTrouble(): void
  onLevel(level: number): void
}

export interface VisitRecording {
  startedAt: number
  durationS: number
  /** The whole visit, or null if this browser cannot record compressed audio. */
  audio: Blob | null
  pieces: Piece[]
  /** Pieces that could not be written down. */
  missed: number
}

export interface VisitSession {
  startedAt: number
  /** Stop, and wait for the last pieces to be written down. */
  stop(): Promise<VisitRecording>
  /** Stop and throw everything away. */
  cancel(): void
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  return ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported(m))
}

async function writeDown(chunk: Chunk, lang: Lang, keyterms: string[], engine: SttEngine): Promise<string> {
  const wav = encodeWav(chunk.samples)
  for (let attempt = 0; ; attempt++) {
    try {
      return (await transcribe(wav, lang, keyterms, engine, 'visit')).text.trim()
    } catch (e) {
      // One more go after a short wait when the service was busy or the network blinked.
      if (attempt >= 1 || !(e instanceof ApiFailure) || e.kind === 'bad_request') throw e
      await new Promise((r) => setTimeout(r, 2000))
    }
  }
}

export async function startVisit(lang: Lang, keyterms: string[], engine: SttEngine, cb: VisitCallbacks): Promise<VisitSession> {
  const chunker = createChunker()
  const resample = createResampler(audioContext().sampleRate)
  const pieces: Piece[] = []
  let missed = 0
  let queue: Promise<void> = Promise.resolve()
  let open = true
  let heardOff = false
  let endedAt = 0

  const send = (chunk: Chunk | null) => {
    if (!chunk?.speech) return
    const dur = chunk.samples.length / TARGET_RATE
    queue = queue.then(async () => {
      try {
        const text = await writeDown(chunk, lang, keyterms, engine)
        if (isNoise(text)) return
        const piece = { t: Math.round(chunk.startS), dur, text }
        pieces.push(piece)
        cb.onPiece(piece)
        if (open && !heardOff && saysDoctorModeOff(text, lang)) {
          heardOff = true
          cb.onOff()
        }
      } catch (e) {
        console.warn('[doctor] a piece could not be written down:', (e as Error).message)
        missed++
        cb.onTrouble()
      }
    })
  }

  const mic: Mic = await openMic((block) => {
    if (!open) return
    const level = rms(block)
    cb.onLevel(Math.min(1, level * 9))
    send(chunker.push(resample(block), level))
  })
  const startedAt = Date.now()

  // The whole visit, compressed, for the family.
  const mime = pickMime()
  const parts: Blob[] = []
  let recorder: MediaRecorder | null = null
  if (mime) {
    try {
      recorder = new MediaRecorder(mic.stream, { mimeType: mime, audioBitsPerSecond: 24_000 })
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data)
      recorder.start(5000)
    } catch (e) {
      console.warn('[doctor] cannot keep the audio:', (e as Error).message)
      recorder = null
    }
  }
  const recorded = new Promise<Blob | null>((resolve) => {
    if (!recorder) return resolve(null)
    recorder.onstop = () => resolve(parts.length ? new Blob(parts, { type: mime!.split(';')[0] }) : null)
  })

  const close = () => {
    if (!open) return false
    open = false
    endedAt = Date.now()
    cb.onLevel(0)
    if (recorder?.state === 'recording') recorder.stop()
    mic.close()
    return true
  }

  return {
    startedAt,
    async stop() {
      if (close()) send(chunker.flush())
      const audio = await recorded
      await queue
      return { startedAt, durationS: Math.round((endedAt - startedAt) / 1000), audio, pieces, missed }
    },
    cancel() {
      close()
    },
  }
}
