/* Small text jobs for a recorded visit. Pure, for tests. */

/** One piece of the visit as speech-to-text returned it. */
export interface Piece {
  /** seconds from the start of the visit */
  t: number
  /** how long the piece is, seconds */
  dur: number
  text: string
}

/** "Doctor mode off" in the ways she may say it, in English, Hindi or Tamil, and in either script. */
const OFF = [
  /(stop|end|close)\s+(the\s+)?doctor\s*-?\s*mode/i,
  /(डॉक्टर|डाक्टर|डॉक्टर्)\s*-?\s*(मोड|मोड़|मोड्)\s*(बंद|बन्द|ऑफ़|ऑफ|आफ|ऑफ़्)/,
  /(டாக்டர்|டொக்டர்|மருத்துவர்)\s*-?\s*(மோட்|மோடு|மோட)\s*(ஆஃப்|ஆப்|ஆஃப|நிறுத்து|முடி)/,
]

/* Speech-to-text often mangles the English phrase ("Dr. Modoff", "doctor mod off"), so it is also looked for with the
   spaces and dots taken out. */
const OFF_LATIN = /doctormod?e?(off?|band|bandh|close|stop|khatam)(?![a-z])/

export function saysDoctorModeOff(text: string): boolean {
  if (OFF.some((re) => re.test(text))) return true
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

/** The languages heard, from the scripts the words were written in. */
export function spokenLanguages(texts: string[]): string[] {
  const all = texts.join(' ')
  const found: string[] = []
  if (/[ऀ-ॿ]/.test(all)) found.push('Hindi')
  if (/[஀-௿]/.test(all)) found.push('Tamil')
  if (/[A-Za-z]{3,}/.test(all)) found.push('English')
  return found
}

/** The script a block of transcript is in, for its lang attribute (fonts and screen readers). */
export function scriptLang(texts: string[]): 'hi' | 'ta' | 'en' {
  const all = texts.join(' ')
  const hi = (all.match(/[ऀ-ॿ]/g) ?? []).length
  const ta = (all.match(/[஀-௿]/g) ?? []).length
  if (!hi && !ta) return 'en'
  return hi >= ta ? 'hi' : 'ta'
}
