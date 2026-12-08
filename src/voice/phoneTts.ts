/* Free speaking: the phone's own text-to-speech voice (on Android, Google's voices, already installed and
   working offline; in Chrome on a laptop, Google's online voices). Plainer than Aashna's Sarvam voices, but it costs
   nothing and starts instantly.
   Browsers fail here without saying so: a voice that cannot read Hindi "starts" and "ends" within a few milliseconds,
   and an online voice that cannot be reached never starts. So every sentence is checked: if no sound came out, the
   next voice for the language is tried, then the browser's own choice, and only then does it give up, with the
   reason (no voice for the language, or none that works), so the screen can tell her instead of staying silent. */
import { LANGUAGES } from '../../api/_lib/languages'
import { manOf, type AashnaLook, type Lang } from '../state/types'
import type { Playback } from './player'

const LANG_CODE = (lang: Lang) => LANGUAGES[lang].locale
// Voices known to be female, so Aashna does not suddenly sound like a man where there is a choice. Edge names its
// voices in their own script when it can (Microsoft स्वरा Online, Microsoft பல்லவி Online), so both spellings.
const FEMALE = /swara|स्वरा|kalpana|कल्पना|heera|हीरा|lekha|pallavi|பல்லவி|saranya|சரண்யா|neerja|veena|raveena|aditi|female|woman|zira|samantha/i
// And the men, for Beta and Karan: Edge's Madhur, Valluvar and Prabhat, Windows' Hemant and Ravi, Apple's Rishi.
const MALE = /madhur|मधुर|valluvar|வள்ளுவர்|prabhat|प्रभात|hemant|हेमंत|ravi|rishi|aarav|kunal|rehaan|male|man/i
/** An online voice can take a moment to start; longer than this and it is not coming. */
const START_WAIT_MS = 5000
/** Real speech of a few letters lasts longer than this; an "end" sooner means nothing was said. */
const SILENT_MS = 150

export class PhoneVoiceError extends Error {
  /** missing: no voice for the language at all; failed: there is one, but it made no sound */
  reason: 'missing' | 'failed'
  constructor(reason: PhoneVoiceError['reason'], lang: Lang) {
    super(`no ${reason === 'missing' ? '' : 'working '}phone voice for ${LANG_CODE(lang)}`)
    this.reason = reason
  }
}

export function phoneTtsAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

type VoiceInfo = Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>

/** The installed voices for a language, best first: Indian variant, a woman's (or for Beta and Karan a man's) when
    we can tell, on the device. */
export function rankVoices<V extends VoiceInfo>(voices: V[], lang: Lang, man = false): V[] {
  const want = lang === 'en' ? 'en' : lang
  const matches = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().split('-')[0] === want)
  const gender = (v: V) => (man ? (MALE.test(v.name) && !FEMALE.test(v.name) ? 4 : FEMALE.test(v.name) ? -4 : 0) : FEMALE.test(v.name) ? 4 : 0)
  const score = (v: V) => (v.lang.replace('_', '-').toLowerCase().endsWith('-in') ? 8 : 0) + gender(v) + (v.localService ? 2 : 0) + (/google/i.test(v.name) ? 1 : 0)
  return matches.sort((a, b) => score(b) - score(a))
}

/** The best installed voice for a language, or null. */
export function pickVoice<V extends VoiceInfo>(voices: V[], lang: Lang, man = false): V | null {
  return rankVoices(voices, lang, man)[0] ?? null
}

const isMale = (v: VoiceInfo | null) => !!v && MALE.test(v.name) && !FEMALE.test(v.name)

/** The voices a man tries, in order: Beta the best man's voice for the language, Karan the next one, so the two
    sound different where the phone has two men's voices. */
export function voicesForMan<V extends VoiceInfo>(ranked: V[], look: AashnaLook): V[] {
  if (look !== 'karan' || !isMale(ranked[0]) || !isMale(ranked[1] ?? null)) return ranked
  return [ranked[1], ranked[0], ...ranked.slice(2)]
}

/** How high to speak. A man in a man's voice speaks naturally (Karan a touch lower). A phone with no man's voice
    (Android names its voices only by language, so a web page cannot pick one) speaks lower instead: not a real
    man's voice, but closer to the face she sees. */
export function pitchFor(look: AashnaLook, voice: VoiceInfo | null): number {
  if (!manOf(look)) return 1.05
  const karan = look === 'karan'
  return isMale(voice) ? (karan ? 0.92 : 1) : karan ? 0.72 : 0.82
}

const waited = new Set<Lang>()

/** The voices for a language. They load a moment after the page (online ones after the rest), so the first time
    a language has none yet, wait a little for them. */
export async function voicesFor(lang: Lang, man = false): Promise<SpeechSynthesisVoice[]> {
  if (!phoneTtsAvailable()) return []
  const ranked = () => rankVoices(speechSynthesis.getVoices(), lang, man)
  if (ranked().length || waited.has(lang)) return ranked()
  waited.add(lang)
  await new Promise<void>((resolve) => {
    const check = () => {
      if (ranked().length) finish()
    }
    const finish = () => {
      clearTimeout(timer)
      speechSynthesis.removeEventListener('voiceschanged', check)
      resolve()
    }
    const timer = window.setTimeout(finish, 2000)
    speechSynthesis.addEventListener('voiceschanged', check)
  })
  return ranked()
}

/** Call inside a tap: Chrome lets a page speak only after the person has touched it. */
export function unlockPhoneVoice() {
  if (!phoneTtsAvailable() || speechSynthesis.speaking) return
  speechSynthesis.resume()
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))
// Chrome can garbage-collect an utterance mid-sentence (it then stops, and "end" never comes): keep the current one.
let current: SpeechSynthesisUtterance | null = null
let lastVoice = ''

/** One try with one voice: the playback once sound has really started, or null if none came out. */
async function attempt(text: string, lang: Lang, voice: SpeechSynthesisVoice | null, pitch: number, onLevel: (level: number) => void): Promise<Playback | null> {
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    speechSynthesis.cancel()
    await pause(150) // on some phones a sentence started right after cancel() is dropped
  }
  speechSynthesis.resume() // Chrome can leave speech paused, e.g. after the tab was in the background
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang ?? LANG_CODE(lang)
  if (voice) u.voice = voice
  u.rate = 0.92
  u.pitch = pitch
  current = u

  let startedAt = 0
  let finished = false
  let meter = 0
  let safety = 0
  let resolveDone: () => void = () => {}
  const done = new Promise<void>((r) => (resolveDone = r))
  const end = () => {
    if (finished) return
    finished = true
    clearInterval(meter)
    clearTimeout(safety)
    onLevel(0)
    if (current === u) current = null
    resolveDone()
  }

  const spoke = await new Promise<boolean>((resolve) => {
    const noStart = window.setTimeout(() => {
      speechSynthesis.cancel()
      end()
      resolve(false)
    }, START_WAIT_MS)
    u.onstart = () => {
      clearTimeout(noStart)
      startedAt = performance.now()
      window.setTimeout(() => resolve(true), SILENT_MS + 50)
    }
    u.onend = () => {
      clearTimeout(noStart)
      const silent = !startedAt || (performance.now() - startedAt < SILENT_MS && text.trim().length >= 4)
      end()
      resolve(!silent)
    }
    u.onerror = (e) => {
      clearTimeout(noStart)
      end()
      // Stopped on purpose (she tapped, or another sentence took over) is not a broken voice.
      resolve(e.error === 'interrupted' || e.error === 'canceled')
    }
    speechSynthesis.speak(u)
  })
  if (!spoke) return null

  // No audio stream to measure here either: Aashna moves with the words (boundary events) and a gentle rhythm.
  let boundary = 0
  u.onboundary = () => (boundary = performance.now())
  if (!finished) {
    meter = window.setInterval(() => {
      const t = performance.now()
      onLevel(0.22 + 0.35 * Math.abs(Math.sin(t / 130)) + (t - boundary < 160 ? 0.2 : 0))
    }, 60)
    // Some phones never fire "end"; never leave Aashna stuck in speaking.
    safety = window.setTimeout(end, Math.min(45_000, 2500 + text.length * 110))
  }
  return {
    done,
    stop: () => {
      if (!finished) speechSynthesis.cancel()
      end()
    },
  }
}

export async function sayOnPhone(text: string, lang: Lang, onLevel: (level: number) => void, look: AashnaLook = 'braid'): Promise<Playback> {
  if (!phoneTtsAvailable()) throw new PhoneVoiceError('missing', lang)
  const ranked = voicesForMan(await voicesFor(lang, !!manOf(look)), look)
  // The two best voices for the language, then whatever the browser itself picks for it. But not when it plainly
  // has no voice for Hindi or Tamil: its pick is then an English voice, which skips the Hindi words and reads out
  // only the numbers and English names. (A browser that lists no voices at all may still speak: try it.)
  const browserPick = lang === 'en' || speechSynthesis.getVoices().length === 0
  for (const voice of [...ranked.slice(0, 2), ...(browserPick || ranked.length ? [null] : [])]) {
    const pb = await attempt(text, lang, voice, pitchFor(look, voice), onLevel)
    const name = voice ? `${voice.name} (${voice.lang})` : `the browser's choice for ${LANG_CODE(lang)}`
    if (pb) {
      if (name !== lastVoice) console.info(`[aashna] speaking with ${name}`)
      lastVoice = name
      return pb
    }
    console.warn(`[aashna] no sound from ${name}`)
  }
  throw new PhoneVoiceError(ranked.length ? 'failed' : 'missing', lang)
}
