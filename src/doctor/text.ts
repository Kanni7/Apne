/* Small text jobs for a recorded visit. Pure, for tests. */
import { hasScript, LANGS, LANGUAGES, scriptOf, spellings, type Lang, type ScriptLang } from '../../api/_lib/languages'
import { heardIn } from '../voice/emergency'

/** One piece of the visit as speech-to-text returned it. */
export interface Piece {
  /** seconds from the start of the visit */
  t: number
  /** how long the piece is, seconds */
  dur: number
  text: string
}

/** "Doctor mode off" in the ways she may say it, in her language, English and Hindi (api/_lib/languages.ts). */
const offIn = (lang?: Lang): RegExp[] => heardIn(lang).flatMap((l) => [...LANGUAGES[l].doctorOff])

/* Speech-to-text often mangles the English phrase ("Dr. Modoff", "doctor mod off"), so it is also looked for with the
   spaces and dots taken out. */
const OFF_LATIN = /doctormod?e?(off?|band|bandh|close|stop|khatam)(?![a-z])/

export function saysDoctorModeOff(text: string, lang?: Lang): boolean {
  const heard = spellings(text)
  if (offIn(lang).some((re) => heard.some((h) => re.test(h)))) return true
  const words = text.toLowerCase().replace(/\bdr\b\.?/g, 'doctor').split(/[^a-z]+/).filter(Boolean)
  // Glue runs of two to four words together, so "dr. modoff" and "doctor mode off" both read "doctormod(e)off".
  for (let i = 0; i < words.length; i++) {
    if (words[i] !== 'doctor') continue
    for (let n = 2; n <= 4; n++) if (OFF_LATIN.test(words.slice(i, i + n).join(''))) return true
  }
  return false
}

/** Whisper fills silence or noise with these when nothing was really said. A piece that is only this is dropped. */
const NOISE = /^[\s.,!?।-]*(thank you( (so much|very much))?|thanks( for watching)?|bye|you|subtitles? by.*|सब्सक्राइब.*|धन्यवाद|शुक्रिया|நன்றி)[\s.,!?।-]*$/i

export function isNoise(text: string): boolean {
  return !text.trim() || NOISE.test(text.trim())
}

/** Splits each piece into sentences, each with roughly when it was said (by its place in the piece), so every line
    of the transcript can be given a speaker. */
export function sentences(pieces: Piece[]): { t: number; text: string }[] {
  const out: { t: number; text: string }[] = []
  for (const p of pieces) {
    const parts: string[] = []
    for (const s of p.text.split(/(?<=[।॥.!?])\s+/)) {
      const part = s.trim()
      if (!part) continue
      // "Dr. Rao" is one name, not the end of a sentence.
      if (parts.length && /\b(Dr|Mr|Mrs|Ms|Prof|St|Smt|Shri)\.$/i.test(parts[parts.length - 1])) parts[parts.length - 1] += ` ${part}`
      else parts.push(part)
    }
    const total = parts.reduce((n, s) => n + s.length, 0) || 1
    let before = 0
    for (const s of parts) {
      out.push({ t: Math.round(p.t + (before / total) * p.dur), text: s })
      before += s.length
    }
  }
  return out
}

const SCRIPT_LANGS = LANGS.filter(hasScript)
const inScript = (l: ScriptLang, flags = '') => new RegExp(`[${scriptOf(l).range}]`, `u${flags}`)

/** Her language first, so that of the languages sharing a script (Hindi and Marathi in Devanagari) hers is named. */
const preferring = (prefer?: Lang) => (prefer && hasScript(prefer) ? [prefer, ...SCRIPT_LANGS.filter((l) => l !== prefer)] : SCRIPT_LANGS)

/** The languages heard, from the scripts the words were written in. Languages that share a script cannot be told
    apart this way: hers is named if it is one of them, else the first one listed. */
export function spokenLanguages(texts: string[], prefer?: Lang): string[] {
  const all = texts.join(' ')
  const found: string[] = []
  const scripts = new Set<string>()
  for (const l of preferring(prefer)) {
    const { range } = scriptOf(l)
    if (scripts.has(range)) continue
    scripts.add(range)
    if (inScript(l).test(all)) found.push(LANGUAGES[l].english)
  }
  if (/[A-Za-z]{3,}/.test(all)) found.push('English')
  return found
}

/** The script a block of transcript is in, for its lang attribute (fonts and screen readers). */
export function scriptLang(texts: string[], prefer?: Lang): Lang {
  const all = texts.join(' ')
  let best: Lang = 'en'
  let most = 0
  for (const l of preferring(prefer)) {
    const n = (all.match(inScript(l, 'g')) ?? []).length
    if (n > most) [best, most] = [l, n]
  }
  return best
}
