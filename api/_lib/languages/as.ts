/* Assamese. Respectful (আপুনি, -অক: কওক, কৰক); first-person verbs do not change with the speaker's gender. Sarvam
   hears it but has no Assamese voice, so the Bengali voice reads it, with the two letters only Assamese has swapped. */
import type { Language } from '../languages.js'

/* Some letters can be typed two ways, and speech-to-text gives either: ড় ঢ় য় as one letter or as ড ঢ য with a dot below
   (Unicode's NFC form uses the second), ো ৌ as one vowel sign or two; and some recognisers write Assamese ৰ as Bengali
   র. A phrase is matched in every form. */
const cp = (...codes: number[]) => String.fromCodePoint(...codes)
const TWO_PART: [string, string][] = [
  [cp(0x9dc), cp(0x9a1, 0x9bc)], // ড়
  [cp(0x9dd), cp(0x9a2, 0x9bc)], // ঢ়
  [cp(0x9df), cp(0x9af, 0x9bc)], // য়
  [cp(0x9cb), cp(0x9c7, 0x9be)], // ো
  [cp(0x9cc), cp(0x9c7, 0x9d7)], // ৌ
  [cp(0x9f0), cp(0x9b0)], // ৰ, sometimes written as Bengali র
]
function anyForm(pattern: string, flags = ''): RegExp {
  let s = pattern
  for (const [one, two] of TWO_PART) s = s.split(two).join(one)
  for (const [one, two] of TWO_PART) s = s.split(one).join(`(?:${one}|${two})`)
  return new RegExp(s, flags)
}

export const as: Language = {
  english: 'Assamese',
  native: 'অসমীয়া',
  hello: 'নমস্কাৰ',
  locale: 'as-IN',
  script: { name: 'Assamese (Bengali-Assamese letters)', range: 'ঀ-৿' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'পুৱা', afternoon: 'দুপৰীয়া', evening: 'আবেলি', night: 'ৰাতি', say: '{part} {time} বজাত' },
  calendar: {
    days: ['দেওবাৰ', 'সোমবাৰ', 'মঙ্গলবাৰ', 'বুধবাৰ', 'বৃহস্পতিবাৰ', 'শুক্ৰবাৰ', 'শনিবাৰ'],
    months: ['জানুৱাৰী', 'ফেব্ৰুৱাৰী', 'মাৰ্চ', 'এপ্ৰিল', 'মে’', 'জুন', 'জুলাই', 'আগষ্ট', 'ছেপ্তেম্বৰ', 'অক্টোবৰ', 'নৱেম্বৰ', 'ডিচেম্বৰ'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Assamese in Assamese script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal or Sanskritised, and never Bengali: use Assamese words and spellings, with ৰ and ৱ (ৰাতি, পৰিয়াল, কেৱল), not র. ' +
    'Always use the respectful "আপুনি" (আপোনাৰ, আপোনাক) and its verb forms (কওক, কৰক, খাওক, আছে, খালে); never "তুমি" or "তই" ' +
    'or their command forms (কোৱা, কৰা, খোৱা; ক, কৰ, খা). Assamese verbs do not change with your gender (মই শুনি আছোঁ, মই জনাই দিম). ' +
    'Write grammatically correct, natural Assamese, e.g. "আপুনি ঔষধটো খালে নে?", "আপোনাৰ পৰিয়ালক", "দুপৰীয়া 2 বজাত". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not টেলমা).',
  notesStyle: 'respectful, simple spoken Assamese with আপুনি and its verb forms (খাওক, কৰক), as a caring young woman of the family would speak',
  whisperHint: 'আশনা, মোৰ পিছৰ ঔষধ কেতিয়া? প্ৰিয়ালৈ এটা ফ’ন কৰক।',
  visitHint: 'নমস্কাৰ, কওকচোন কি অসুবিধা হৈছে? BP অলপ high আছে। Telma 40 ৰাতিপুৱা জলপানৰ পিছত এটাকৈ খাব।',
  // Sarvam has no Assamese voice: the Bengali one reads it, with ৰ and ৱ (which it does not know) swapped.
  voice: { as: 'bn-IN', letters: { 'ৰ': 'র', 'ৱ': 'ও' } },
  emergency: [
    // "save me": মোক বচোৱা / বচাওক, and the Bengali-like বাঁচাও; not বচাওঁ ("we save")
    anyForm('মোক বচোৱা|মোক বচা|বচাও(?!ঁ)|বাঁ?চাও'),
    // "I fell": পৰি গ’লোঁ / পৰি গৈছোঁ, মই পৰিলোঁ, পিছলি / বাগৰি পৰিলোঁ; not পিছ পৰি গ’লোঁ ("I fell behind")
    anyForm("(?<!পিছ )পৰি (?:গ[’'ʼ]?লোঁ?|গৈছোঁ?)|মই (?:মাটিত |তলত )?পৰিলোঁ?|(?:পিছলি|বাগৰি) পৰিলোঁ?"),
    // "chest pain": বুকুত বিষ, বুকুৰ বিষ, বুকু বিষাইছে; not বিষয় ("about")
    anyForm('বুকু(?:ত|ৰ|খন|খনত)? ?(?:বৰ |খুব |জোৰকৈ |বেয়াকৈ |হঠাতে )?(?:বিষ(?![\\u09AF\\u09DF])|বিষাই)'),
    // "can't breathe": উশাহ ল’ব পৰা নাই / ল’ব নোৱাৰোঁ, উশাহ লোৱাত কষ্ট হৈছে, উশাহ বন্ধ হৈ আহিছে, উশাহ নাপাওঁ
    anyForm("উশাহ (?:ল[’'ʼ]?ব পৰা নাই|ল[’'ʼ]?ব নোৱাৰোঁ?|লোৱাত (?:বৰ |খুব )?কষ্ট হৈ(?:ছে| আছে)|বন্ধ হৈ)|উশাহ নাপাওঁ?"),
    anyForm('(?:অ্যা|এ্যা|এ|আ)ম্বুল(?:ে|্যা|া)ন্স|ambulance', 'i'),
  ],
  doctorOff: [anyForm("(?:ডাক্তৰ|ডক্টৰ)\\s*-?\\s*(?:ম[’'ʼ]?ড|মোড|মোড়|মড)\\s*(?:অফ|অ[’'ʼ]ফ|বন্ধ|ৰখক|ৰখোৱা|শেষ)")],
}
