/* Free listening: the speech recognition built into Chrome (on Android and on laptops). Google runs it at no cost
   to us, and it shows her words while she is still speaking. Not every browser has it (Firefox, some in-app
   browsers), and some have it switched off (Brave); then the app records and uses the free Groq Whisper instead. */
import { LANGUAGES } from '../../api/_lib/languages'
import type { Lang } from '../state/types'
import { MicError } from './recorder'

interface RecognitionResult {
  isFinal: boolean
  0: { transcript: string }
}
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<RecognitionResult> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => Recognition

const LANG_CODE = (lang: Lang) => LANGUAGES[lang].locale

/** The browser said no in a way that will not change this session (switched off, language missing). */
export class BrowserSttUnavailable extends Error {}

let broken = false

function ctor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function browserSttUsable(): boolean {
  return !broken && typeof window !== 'undefined' && ctor() !== null
}

export interface Listener {
  /** Finish now; keeps what was heard so far. */
  stop(): void
  cancel(): void
  /** What she said, or null when nothing was heard. */
  done: Promise<string | null>
}

export function listenInBrowser(lang: Lang, onPartial: (text: string) => void, onLevel: (level: number) => void): Listener {
  if (!window.isSecureContext) throw new MicError('insecure')
  const Ctor = ctor()
  if (!Ctor) throw new BrowserSttUnavailable()
  const r = new Ctor()
  r.lang = LANG_CODE(lang)
  r.interimResults = true
  r.continuous = false
  r.maxAlternatives = 1

  let finalText = ''
  let interim = ''
  let error: string | null = null
  let cancelled = false
  let speaking = false
  let lastResult = 0

  // The browser does not share the microphone level, so Aashna's ripples follow her speech events instead.
  const meter = window.setInterval(() => {
    const active = speaking || performance.now() - lastResult < 700
    onLevel(active ? 0.25 + 0.4 * Math.abs(Math.sin(performance.now() / 160)) * (0.6 + 0.4 * Math.random()) : 0.02)
  }, 70)

  r.onspeechstart = () => (speaking = true)
  r.onspeechend = () => (speaking = false)
  r.onresult = (e) => {
    let f = ''
    let i = ''
    for (let k = 0; k < e.results.length; k++) {
      const res = e.results[k]
      if (res.isFinal) f += res[0].transcript
      else i += res[0].transcript
    }
    finalText = f
    interim = i
    lastResult = performance.now()
    onPartial(`${f} ${i}`.replace(/\s+/g, ' ').trim())
  }
  r.onerror = (e) => (error = e.error)

  const done = new Promise<string | null>((resolve, reject) => {
    r.onend = () => {
      clearInterval(meter)
      onLevel(0)
      if (cancelled) return resolve(null)
      const text = `${finalText} ${interim}`.replace(/\s+/g, ' ').trim()
      if (text) return resolve(text)
      switch (error) {
        case null:
        case 'no-speech':
        case 'aborted':
          return resolve(null)
        case 'not-allowed':
          return reject(new MicError('denied'))
        case 'audio-capture':
          return reject(new MicError('unavailable'))
        case 'network':
          if (!navigator.onLine) return reject(new TypeError('offline'))
          broken = true // online but the service refuses: Brave and some in-app browsers
          return reject(new BrowserSttUnavailable(error))
        default: // service-not-allowed, language-not-supported, bad-grammar
          broken = true
          return reject(new BrowserSttUnavailable(error))
      }
    }
  })

  r.start()
  return {
    stop: () => r.stop(),
    cancel: () => {
      cancelled = true
      r.abort()
    },
    done,
  }
}
