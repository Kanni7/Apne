/* Bengali. Respectful (আপনি, -উন: বলুন, করুন); first-person verbs do not change with the speaker's gender. */
import type { Language } from '../languages.js'

/* Some Bengali letters can be typed two ways, and speech-to-text gives either: ড় ঢ় য় as one letter or as ড ঢ য with a
   dot below (Unicode's NFC form uses the second), ো ৌ as one vowel sign or two. A phrase is matched in every form. */
const cp = (...codes: number[]) => String.fromCodePoint(...codes)
const TWO_PART: [string, string][] = [
  [cp(0x9dc), cp(0x9a1, 0x9bc)], // ড়
  [cp(0x9dd), cp(0x9a2, 0x9bc)], // ঢ়
  [cp(0x9df), cp(0x9af, 0x9bc)], // য়
  [cp(0x9cb), cp(0x9c7, 0x9be)], // ো
  [cp(0x9cc), cp(0x9c7, 0x9d7)], // ৌ
]
function anyForm(pattern: string, flags = ''): RegExp {
  let s = pattern
  for (const [one, two] of TWO_PART) s = s.split(two).join(one)
  for (const [one, two] of TWO_PART) s = s.split(one).join(`(?:${one}|${two})`)
  return new RegExp(s, flags)
}

export const bn: Language = {
  english: 'Bengali',
  native: 'বাংলা',
  hello: 'নমস্কার',
  locale: 'bn-IN',
  script: { name: 'Bengali', range: 'ঀ-৿' },
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'সকাল', afternoon: 'দুপুর', evening: 'বিকেল', night: 'রাত', say: '{part} {time} টায়' },
  calendar: {
    days: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
    months: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
    long: '{weekday} {day} {month}',
    short: '{day} {month}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Bengali (চলিত ভাষা, as spoken in Kolkata) in Bengali script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish (সাধু ভাষা) or Sanskritised. Always use "আপনি" and its respectful verb forms (বলুন, করুন, খান, আছেন, খেয়েছেন); ' +
    'never "তুমি" or "তুই" or their forms (বলো, করো, খাও, বল, কর). Bengali verbs do not change with your gender (আমি শুনছি, আমি জানিয়ে দেব). ' +
    'Write grammatically correct, natural Bengali, e.g. "আপনি ওষুধটা খেয়ে নিয়েছেন", "আপনার পরিবারকে", "দুপুর 2টায়"; a medicine is "খাওয়া" in Bengali. ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not টেলমা).',
  notesStyle: 'respectful, simple spoken Bengali with আপনি and its verb forms (খান, করুন), as a caring young woman of the family would speak',
  whisperHint: 'আশনা, আমার পরের ওষুধ কখন? প্রিয়াকে একটা ফোন করুন।',
  visitHint: 'নমস্কার, বলুন কী অসুবিধা হচ্ছে? BP একটু high আছে। Telma 40 সকালে জলখাবারের পরে একটা করে খাবেন।',
  spellExamples: 'Shelcal → শেলক্যাল, Metformin → মেটফরমিন, Atorvastatin → অ্যাটরভাস্ট্যাটিন, BP → বিপি, sugar → সুগার',
  emergency: [
    // "save me": বাঁচাও, বাঁচান (also without the ঁ), but not বাঁচানো ("saving" money or time)
    anyForm('বাঁ?চাও|বাঁ?চান(?![\\u09CB\\u09C7])'),
    // "I fell": পড়ে গেছি / গেলাম / গিয়েছি, আছাড় খেয়েছি
    anyForm('পড়ে ?(?:গেছি|গেলাম|গিয়েছি)|আছাড় খে(?:য়েছি|লাম)'),
    // "chest pain": বুকে (খুব) ব্যথা, বুকের ব্যথা, বুকে যন্ত্রণা, and the common misspelling ব্যাথা
    anyForm('বুক(?:ে|ের)? ?(?:খুব |ভীষণ |ভীষন |প্রচণ্ড |প্রচন্ড |হঠাৎ |চিনচিনে )?(?:ব্যথা|ব্যাথা|বেথা|যন্ত্রণা|যন্ত্রনা)'),
    // "can't breathe": (নিঃ)শ্বাস / দম নিতে পারছি না, শ্বাসকষ্ট হচ্ছে, দম বন্ধ হয়ে আসছে
    anyForm('(?:শ্বাস|স্বাস|শাস|দম) ?নিতে (?:পারছি ?না|পারছি নে|খুব কষ্ট|কষ্ট হচ্ছে)|শ্বাস ?কষ্ট হচ্ছে|দম বন্ধ হয়ে আস'),
    anyForm('(?:অ্যা|এ্যা|এ|আ)ম্বুল(?:ে|্যা|া)ন্স|ambulance', 'i'),
    // in English letters (some recognisers write Bengali this way; Hindi's list already has "bachao")
    /\bbanchao\b|\bbuke (khub |bhishon )?(byatha|byetha|batha|betha)\b|\b(shwash|shash|swash|sash|dom) nite (parchi|parchhi) ?na\b/i,
  ],
  doctorOff: [anyForm('(?:ডাক্তার|ডক্টর|ডাক্টার)\\s*-?\\s*(?:মোড|মোড়|মোড্|মড)\\s*(?:বন্ধ|অফ|থামান|থামাও|শেষ)')],
}
