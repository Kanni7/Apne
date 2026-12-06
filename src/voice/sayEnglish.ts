/* The free plan's phone voices read Hindi and Tamil well, but English in Latin letters badly: a Hindi voice garbles
   "Shelcal 500". So before a Hindi or Tamil sentence is spoken, its English words are rewritten in Hindi or Tamil
   letters the way they are said in English ("शेलकैल फ़ाइव हंड्रेड"), in the same voice. The numbers right after a
   name are said in English too, as people say medicine strengths ("Telma forty"); other numbers, like times, stay
   in her language. Only what is spoken changes: the screen still shows "Shelcal 500".
   Spellings for the sample medicines are built in. Any other word is asked of /api/spell once (Groq's free tier)
   and kept on this phone, so it costs nothing after that. */
import type { Lang } from '../state/types'
import { spell } from './client'

type Script = 'hi' | 'ta'

const BUILT_IN: Record<Script, Record<string, string>> = {
  hi: {
    telma: 'टेल्मा',
    metformin: 'मेटफ़ॉर्मिन',
    shelcal: 'शेलकैल',
    atorvastatin: 'एटोरवास्टैटिन',
    amlodipine: 'एम्लोडिपीन',
    mg: 'मिलीग्राम',
    mcg: 'माइक्रोग्राम',
    ml: 'मिलीलीटर',
    tablet: 'टैबलेट',
    tablets: 'टैबलेट्स',
    capsule: 'कैप्सूल',
    syrup: 'सिरप',
    bp: 'बीपी',
    sugar: 'शुगर',
    dr: 'डॉक्टर',
    aashna: 'आशना',
  },
  ta: {
    telma: 'டெல்மா',
    metformin: 'மெட்ஃபார்மின்',
    shelcal: 'ஷெல்கால்',
    atorvastatin: 'அட்டோர்வாஸ்டாட்டின்',
    amlodipine: 'அம்லோடிபின்',
    mg: 'மில்லிகிராம்',
    mcg: 'மைக்ரோகிராம்',
    ml: 'மில்லிலிட்டர்',
    tablet: 'டேப்லெட்',
    tablets: 'டேப்லெட்ஸ்',
    capsule: 'கேப்சூல்',
    syrup: 'சிரப்',
    bp: 'பிபி',
    sugar: 'சுகர்',
    dr: 'டாக்டர்',
    aashna: 'ஆஷ்னா',
  },
}

/** English number words, in each script: 0–19, then twenty…ninety, hundred, thousand, point. */
const NUMBERS: Record<Script, { ones: string[]; tens: string[]; hundred: string; thousand: string; point: string }> = {
  hi: {
    ones: ['ज़ीरो', 'वन', 'टू', 'थ्री', 'फ़ोर', 'फ़ाइव', 'सिक्स', 'सेवन', 'एट', 'नाइन', 'टेन', 'इलेवन', 'ट्वेल्व', 'थर्टीन', 'फ़ोर्टीन', 'फ़िफ़्टीन', 'सिक्सटीन', 'सेवनटीन', 'एटीन', 'नाइनटीन'],
    tens: ['', '', 'ट्वेंटी', 'थर्टी', 'फ़ोर्टी', 'फ़िफ़्टी', 'सिक्सटी', 'सेवेंटी', 'एटी', 'नाइंटी'],
    hundred: 'हंड्रेड',
    thousand: 'थाउज़ंड',
    point: 'पॉइंट',
  },
  ta: {
    ones: ['ஜீரோ', 'ஒன்', 'டூ', 'த்ரீ', 'ஃபோர்', 'ஃபைவ்', 'சிக்ஸ்', 'செவன்', 'எய்ட்', 'நைன்', 'டென்', 'லெவன்', 'ட்வெல்வ்', 'தர்டீன்', 'ஃபோர்டீன்', 'ஃபிஃப்டீன்', 'சிக்ஸ்டீன்', 'செவன்டீன்', 'எய்டீன்', 'நைன்டீன்'],
    tens: ['', '', 'ட்வென்டி', 'தர்டி', 'ஃபோர்டி', 'ஃபிஃப்டி', 'சிக்ஸ்டி', 'செவன்டி', 'எய்டி', 'நைன்டி'],
    hundred: 'ஹண்ட்ரட்',
    thousand: 'தவுசண்ட்',
    point: 'பாயிண்ட்',
  },
}

/** A number the way a medicine strength is said in English: 40 "forty", 500 "five hundred", 650 "six fifty",
    2.5 "two point five". */
export function englishNumber(digits: string, lang: Script): string {
  const w = NUMBERS[lang]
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
        const said = BUILT_IN[lang][key(t)] ?? lookup(key(t))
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
let learned: Record<Script, Record<string, string>> = { hi: {}, ta: {} }
try {
  const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as typeof learned | null
  if (saved && typeof saved === 'object') learned = { hi: saved.hi ?? {}, ta: saved.ta ?? {} }
} catch {
  // private mode or a bad value: start empty
}
const asked = new Set<string>() // asked this session already (also when it failed): ask again next time she opens the app

async function learn(words: string[], lang: Script, timeoutMs: number) {
  const todo = [...new Set(words.map(key))].filter((w) => w && !BUILT_IN[lang][w] && !learned[lang][w] && !asked.has(`${lang}:${w}`)).slice(0, 20)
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

/** Learn the spellings of these names ahead of time (her medicines), so speaking never waits for them. */
export function learnNames(names: string[], lang: Lang) {
  if (lang === 'en') return
  const words = names.flatMap((n) => n.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [])
  void learn(words, lang, 10_000)
}

/** A sentence ready for the phone's Hindi or Tamil voice. A word it has never seen is looked up first (a second or
    two at most); if that fails, the voice reads the word as it is. */
export async function forPhoneVoice(text: string, lang: Lang): Promise<string> {
  if (lang === 'en' || !/[A-Za-z]/.test(text)) return text
  const lookup = (w: string) => learned[lang][w]
  const first = spellEnglish(text, lang, lookup)
  if (!first.unknown.length) return first.text
  await learn(first.unknown, lang, 2500)
  return spellEnglish(text, lang, lookup).text
}
