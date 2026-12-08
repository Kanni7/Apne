/* Every language APNE speaks, in one list. The app and the server both read it, so a language is either fully there
   (screen, listening, speaking, the companion's manners, the safety phrases) or not there at all.

   Each language has two files:
   - api/_lib/languages/<code>.ts: its entry here (how it is heard, spoken and written, and its safety phrases);
   - src/i18n/lang/<code>.ts: every word on the screen, the companions' names in its script, the sample family's words.
   To add one, copy both files of a language like it, add it to LANGUAGES below and to PACKS in src/i18n/strings.ts,
   and its font to src/main.tsx and src/styles/tokens.css. TypeScript and the tests refuse a language with anything
   missing. Its emergency phrases, "doctor mode off" and the screen's safety lines (Help, falls, doses) need a native
   speaker's check.

   Two plans: Free listens with the browser (or Whisper) and speaks with the phone's own voice, so it offers only the
   languages those do well. Premium listens and speaks with Sarvam, which hears all 22 languages of India's Eighth
   Schedule; its voices speak 11, and the others are read by the voice of a language written in the same letters.

   Nothing here is secret: the browser loads this file too. */
import { en } from './languages/en.js'
import { hi } from './languages/hi.js'
import { bn } from './languages/bn.js'
import { mr } from './languages/mr.js'
import { te } from './languages/te.js'
import { ta } from './languages/ta.js'
import { kn } from './languages/kn.js'
import { gu } from './languages/gu.js'
import { ur } from './languages/ur.js'
import { or } from './languages/or.js'
import { ml } from './languages/ml.js'
import { pa } from './languages/pa.js'
import { as } from './languages/as.js'
import { mai } from './languages/mai.js'
import { sat } from './languages/sat.js'
import { ks } from './languages/ks.js'
import { ne } from './languages/ne.js'
import { sd } from './languages/sd.js'
import { doi } from './languages/doi.js'
import { kok } from './languages/kok.js'
import { mni } from './languages/mni.js'
import { brx } from './languages/brx.js'
import { sa } from './languages/sa.js'

/** A writing system other than Latin letters. */
export interface Script {
  /** For the language model, e.g. "Devanagari (as used for Hindi)". */
  name: string
  /** Its Unicode block(s) as a regex character range, e.g. "ऀ-ॿ". */
  range: string
}

export interface Language {
  /** In English, for the family app and the language model: "Tamil". */
  english: string
  /** In its own script, as she would recognise it: "தமிழ்". */
  native: string
  /** "Hello" in it, for the language picker. */
  hello: string
  /** BCP 47 locale for the browser's listening and voices, and for dates: "ta-IN". */
  locale: string
  /** Sarvam's code for it, when not the same as `locale` (Odia: "od-IN"). */
  sarvamCode?: string
  /** null: written in Latin letters (English only). */
  script: Script | null
  /** Written right to left (Urdu, Kashmiri, Sindhi). */
  rtl?: boolean
  /** Only on Premium: the free plan has no good way to hear or speak it. */
  premiumOnly?: boolean
  /** For a Premium-only language: the free language most of its speakers also know, used when Premium ends. */
  fallback?: string
  /** The full stop at the end of a sentence. */
  stop: string
  /** Sarvam speech-to-text: "codemix" keeps English words (medicine names, "BP") in Latin letters; "transcribe"
      writes everything in the language's own script. */
  sarvamMode: 'codemix' | 'transcribe'
  /** How a clock time is said: the word for each part of the day, and the whole phrase with {part} and {time}
      ("{part} {time} बजे"). null: the English way, "1:30 PM". */
  clock: { morning: string; afternoon: string; evening: string; night: string; say: string } | null
  /** Dates in its own words (from Unicode CLDR), so they read the same whatever the phone's browser knows: days from
      Sunday, months from January, and the long ("Tuesday, 8 December") and short ("8 December") dates with {weekday},
      {day} and {month}. Digits stay 0–9, as in doses and times. Without it: the English way. */
  calendar?: { days: readonly string[]; months: readonly string[]; long: string; short: string }
  /** How the companion must speak it, for the language model. `man`: the companion is Beta or Karan. */
  manners: (man: boolean) => string
  /** The same, in a few words, for the doctor's-visit notes written to her. */
  notesStyle: string
  /** An everyday sentence in the language. Whisper copies the script of its prompt, so without it Hindi can come back
      in English letters ("meri agli dawa"), which reads badly and slips past the emergency-word check. */
  whisperHint: string
  /** The same for a doctor's visit: a doctor talking in the usual Indian mix, medicine names in English letters. */
  visitHint: string
  /** For the free voice, English medicine names written in this script the way they are said in English: examples
      for the language model. Free languages with a script of their own only. */
  spellExamples?: string
  /** How Sarvam speaks it. Left out: in its own voice, with the character's newest (v4) voice. */
  voice?: {
    /** Sarvam has no voice for it: the voice of this language (a Sarvam code, e.g. "hi-IN") reads it, written in the
        same letters, with that language's accent. */
    as?: string
    /** Sarvam's newest voices (bulbul:v4-flash) do not speak it yet; the older ones (bulbul:v3) do. */
    older?: boolean
    /** Its letters are ones no Sarvam voice reads (Urdu, Santali): before speaking, the text is rewritten in these
        letters, the way it sounds, for the voice in `as`. */
    rewrite?: 'Devanagari'
    /** Letters the voice in `as` does not know, swapped for the nearest it does (Assamese ৰ → Bengali র). */
    letters?: Record<string, string>
  }
  /** Phrases that can only mean danger ("I fell", "chest pain"), in its script and as recognisers sometimes write it
      in English letters. Heard, they start the Help countdown at once, before (and regardless of) the language model.
      Only unambiguous phrases: softer ones ("help", "मदद") are left to the model. */
  emergency: readonly RegExp[]
  /** "Doctor mode off" as she may say it, so a visit recording stops without the language model. */
  doctorOff: readonly RegExp[]
}

/** In the order the language picker shows them: the free languages first, then by number of speakers. */
export const LANGUAGES = {
  en,
  hi,
  bn,
  mr,
  te,
  ta,
  kn,
  gu,
  ur,
  or,
  ml,
  pa,
  as,
  mai,
  sat,
  ks,
  ne,
  sd,
  doi,
  kok,
  mni,
  brx,
  sa,
} satisfies Record<string, Language>

export type Lang = keyof typeof LANGUAGES

/** Every language written in a script of its own: all but English. */
export type ScriptLang = Exclude<Lang, 'en'>

export const LANGS = Object.keys(LANGUAGES) as Lang[]

/** The languages the free plan offers. */
export const FREE_LANGS = LANGS.filter((l) => !language(l).premiumOnly)

export function isLang(x: unknown): x is Lang {
  return typeof x === 'string' && Object.hasOwn(LANGUAGES, x)
}

export function language(lang: Lang): Language {
  return LANGUAGES[lang]
}

export function hasScript(lang: Lang): lang is ScriptLang {
  return LANGUAGES[lang].script !== null
}

export function scriptOf(lang: ScriptLang): Script {
  return LANGUAGES[lang].script!
}

/** Whether she can use the language on her plan. */
export function onPlan(lang: Lang, premium: boolean): boolean {
  return premium || !language(lang).premiumOnly
}

/** The language she uses on her plan: a Premium-only language becomes its free fallback when Premium ends. */
export function forPlan(lang: Lang, premium: boolean): Lang {
  if (onPlan(lang, premium)) return lang
  const back = language(lang).fallback
  return isLang(back) && onPlan(back, premium) ? back : 'en'
}

/** Sarvam's code for the language, for listening. */
export function sarvamCode(lang: Lang): string {
  return language(lang).sarvamCode ?? language(lang).locale
}

/** "a, b or c": a list in an English sentence, for the language model. */
export function joinList(items: string[], join = 'or'): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${join} ${items.at(-1)}`
}

/* Indian scripts can store some letters two ways: ज़, ড়, ଡ଼ as one character or as the letter plus a dot (nukta), and ো
   as one vowel sign or two. Speech-to-text gives either, and Unicode's NFC does not join the nukta ones, so each one's
   joined and split forms are listed here. */
const JOINED: [split: string, joined: string][] = []
for (let cp = 0x0900; cp < 0x0e00; cp++) {
  const c = String.fromCodePoint(cp)
  const split = c.normalize('NFD')
  if (split !== c) JOINED.push([split, c])
}

/** What was heard, in every way its letters can be stored, so a phrase written either way is found. */
export function spellings(text: string): string[] {
  const split = text.normalize('NFD')
  let joined = split
  for (const [s, j] of JOINED) joined = joined.replaceAll(s, j)
  return [...new Set([text, text.normalize('NFC'), split, joined])]
}
