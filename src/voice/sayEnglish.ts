/* The free plan's phone voices read Hindi and Tamil well, but English in Latin letters badly: a Hindi voice garbles
   "Shelcal 500". So before a sentence in a language with its own script is spoken, its English words are rewritten in
   that script's letters the way they are said in English ("शेलकैल फ़ाइव हंड्रेड"), in the same voice. The numbers right after a
   name are said in English too, as people say medicine strengths ("Telma forty"); other numbers, like times, stay
   in her language. Only what is spoken changes: the screen still shows "Shelcal 500".
   Spellings for the sample medicines are built in. Any other word is asked of /api/spell once (Groq's free tier)
   and kept on this phone, so it costs nothing after that.
   The number words and built-in spellings of each language are in its file (src/i18n/lang, `spokenEnglish`); a
   language without them is spoken as it is, English words and all. */
import { hasScript, language, type ScriptLang } from '../../api/_lib/languages'
import { spokenEnglish } from '../i18n/strings'
import type { Lang } from '../state/types'
import { spell } from './client'

type Script = ScriptLang

/** A number the way a medicine strength is said in English: 40 "forty", 500 "five hundred", 650 "six fifty",
    2.5 "two point five". */
export function englishNumber(digits: string, lang: Script): string {
  const w = spokenEnglish(lang)?.numbers
  if (!w) return digits
  const [whole, frac] = digits.split('.')
  const n = Number(whole)
  const small = (k: number) => (k < 20 ? w.ones[k] : w.tens[Math.floor(k / 10)] + (k % 10 ? ` ${w.ones[k % 10]}` : ''))
  const each = (s: string) => [...s].map((d) => w.ones[Number(d)]).join(' ')
  let out: string
  if (whole.length > 1 && whole.startsWith('0')) out = each(whole)
  else if (n < 100) out = small(n)
  else if (n < 1000) {
    const h = Math.floor(n / 100)
    const rest = n % 100
    out = rest === 0 ? `${w.ones[h]} ${w.hundred}` : rest < 10 ? `${w.ones[h]} ${w.hundred} ${w.ones[rest]}` : `${w.ones[h]} ${small(rest)}`
  } else if (n < 10000 && n % 1000 === 0) out = `${w.ones[n / 1000]} ${w.thousand}`
  else if (n < 10000 && n % 100 === 0) out = `${small(n / 100)} ${w.hundred}`
  else out = each(whole)
  return frac ? `${out} ${w.point} ${each(frac)}` : out
}

// An English name as it appears in a reply: words, with any numbers and units that follow it ("Amlodipine 5 mg").
const RUN = /[A-Za-z][A-Za-z'’-]*(?:[ \t]*(?:\d+(?:\.\d+)?|[A-Za-z][A-Za-z'’-]*))*/g
const TOKEN = /[A-Za-z][A-Za-z'’-]*|\d+(?:\.\d+)?/g
const key = (word: string) => word.toLowerCase().replace(/’/g, "'").replace(/[-']+$/, '')

/** The text with its English names spelled for a Hindi or Tamil voice, and the words it has no spelling for yet. */
export function spellEnglish(text: string, lang: Script, lookup: (word: string) => string | undefined): { text: string; unknown: string[] } {
  const unknown = new Set<string>()
  const out = text.replace(RUN, (run) =>
    (run.match(TOKEN) ?? [])
      .map((t) => {
        if (/^\d/.test(t)) return englishNumber(t, lang)
        const said = spokenEnglish(lang)?.words[key(t)] ?? lookup(key(t))
        if (!said) unknown.add(key(t))
        return said ?? t
      })
      .join(' '),
  )
  return { text: out, unknown: [...unknown] }
}

/* Spellings learned from /api/spell, kept on this phone. */
const STORE = 'apne:spell'
const MAX_KEPT = 400
let learned: Partial<Record<Script, Record<string, string>>> = {}
try {
  const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as typeof learned | null
  if (saved && typeof saved === 'object') learned = saved
} catch {
  // private mode or a bad value: start empty
}
const asked = new Set<string>() // asked this session already (also when it failed): ask again next time she opens the app

async function learn(words: string[], lang: Script, timeoutMs: number) {
  const todo = [...new Set(words.map(key))].filter((w) => w && !spokenEnglish(lang)?.words[w] && !learned[lang]?.[w] && !asked.has(`${lang}:${w}`)).slice(0, 20)
  if (!todo.length) return
  todo.forEach((w) => asked.add(`${lang}:${w}`))
  try {
    const { spelled } = await spell(lang, todo, timeoutMs)
    const kept = { ...learned[lang], ...spelled }
    const keys = Object.keys(kept)
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_KEPT))) delete kept[k]
    learned = { ...learned, [lang]: kept }
    localStorage.setItem(STORE, JSON.stringify(learned))
  } catch (e) {
    console.warn('[aashna] could not spell', todo.join(', '), (e as Error).message)
  }
}

/** The free voice says English names this way in her language: it has a script, number words and examples for /api/spell. */
function spells(lang: Lang): lang is Script {
  return hasScript(lang) && !!spokenEnglish(lang) && !!language(lang).spellExamples
}

/** Learn the spellings of these names ahead of time (her medicines), so speaking never waits for them. */
export function learnNames(names: string[], lang: Lang) {
  if (!spells(lang)) return
  const words = names.flatMap((n) => n.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [])
  void learn(words, lang, 10_000)
}

/** A sentence ready for the phone's voice in her language. A word it has never seen is looked up first (a second or
    two at most); if that fails, the voice reads the word as it is. */
export async function forPhoneVoice(text: string, lang: Lang): Promise<string> {
  if (!spells(lang) || !/[A-Za-z]/.test(text)) return text
  const lookup = (w: string) => learned[lang]?.[w]
  const first = spellEnglish(text, lang, lookup)
  if (!first.unknown.length) return first.text
  await learn(first.unknown, lang, 2500)
  return spellEnglish(text, lang, lookup).text
}
