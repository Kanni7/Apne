/* Manipuri (Meiteilon). Premium only: Sarvam hears it but has no Manipuri voice, so the Bengali voice reads it. It is
   written here in Bengali script, which today's elders learned at school (before Meitei Mayek came back to schools),
   and which that voice can read. Respectful (অদোম, the polite -বিয়ু / -পিয়ু requests: হায়বিয়ু, চাবিয়ু); verbs do not
   change with the speaker's gender. It is not yet known which script Sarvam writes Manipuri in, so the safety phrases
   also listen for a few words in Meitei Mayek and in English letters. */
import type { Language } from '../languages.js'

/* Some Bengali letters can be typed two ways, and speech-to-text gives either: ড় ঢ় য় as one letter or as ড ঢ য with a
   dot below (Unicode's NFC form uses the second), ো ৌ as one vowel sign or two. A phrase is matched in every form. */
const TWO_PART: Record<string, string> = {
  'ড়': 'ড়', // ড়
  'ঢ়': 'ঢ়', // ঢ়
  'য়': 'য়', // য়
  'ো': 'ো', // ো
  'ৌ': 'ৌ', // ৌ
}
function anyForm(pattern: string, flags = ''): RegExp {
  let s = pattern
  for (const [one, two] of Object.entries(TWO_PART)) s = s.split(two).join(one)
  return new RegExp(s.replace(/[ড়ঢ়য়োৌ]/g, (c) => `(?:${c}|${TWO_PART[c]})`), flags)
}

export const mni: Language = {
  english: 'Manipuri',
  native: 'মৈতৈলোন',
  hello: 'খুরুমজরি',
  locale: 'mni-IN',
  script: { name: 'Bengali script (as used for Manipuri)', range: 'ঀ-৿' },
  premiumOnly: true,
  fallback: 'en',
  stop: '।',
  sarvamMode: 'codemix',
  // পুং is the hour: "অয়ুক পুং 8:00" is 8 in the morning.
  clock: { morning: 'অয়ুক', afternoon: 'নুংথিল', evening: 'নুমিদাংবাইরম', night: 'অহিং', say: '{part} পুং {time}' },
  calendar: {
    days: ['নোংমাইজিং', 'নিংথৌকাবা', 'লৈবাকপোকপা', 'য়ুমশকৈশা', 'শগোলশেন', 'ইরাই', 'থাংজ'],
    months: ['জানুৱারি', 'ফেব্রুৱারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'ওগষ্ট', 'সেপ্টেম্বর', 'ওক্টোবর', 'নবেম্বর', 'ডিসেম্বর'],
    long: '{month} {day}, {weekday}',
    short: '{month} {day}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Manipuri (Meiteilon) in Bengali script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'never in Meitei Mayek letters, and never Bengali: use Meiteilon words and grammar (ঐ, অদোম, -গী, -দা, -না, -দগী; verbs in -রি, -রে, -গনি, -দে). ' +
    'Not formal or bookish. Always be respectful to her: use the honorific "অদোম" (অদোমগী, অদোমবু, অদোমদা) and polite requests ending ' +
    'in -বিয়ু / -পিয়ু (হায়বিয়ু, চাবিয়ু, লৈবিয়ু, চৎপিয়ু); never "নং" or "নহাক" (নঙগী, নহাক্কী) and never bare commands (হায়ু, লাক্লু, চৎলু). ' +
    'Manipuri verbs do not change with your gender (ঐ তারি, ঐনা হায়গনি). A medicine is "eaten": হিদাক চাবা. ' +
    'Write natural Manipuri, e.g. "অদোম হিদাক চারব্রা?", "অদোমগী ইমুং মনুংদা", "নুংথিল পুং 2". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not টেলমা).',
  notesStyle: 'respectful, simple spoken Manipuri (Meiteilon) in Bengali script, with অদোম and the polite -বিয়ু forms, as a caring young woman of the family would speak',
  whisperHint: 'আশনা, ঐগী মথংগী হিদাক কদৌঙৈনো? প্রিয়াদা ফোন অমা তৌবিয়ু।',
  visitHint: 'খুরুমজরি, হায়বিয়ু, করি অনা লৈবগে? BP খরা high ওই। Telma 40 অয়ুক্কী চাক মতুংদা অমা চাবিয়ু।',
  // Sarvam has no Manipuri voice: the Bengali one reads it, with ৱ (which it does not know) written as it sounds.
  voice: { as: 'bn-IN', letters: { 'ৱ': 'ওয়' } },
  emergency: [
    // "save me": কনবিয়ু (also কানবিয়ু); Meitei Mayek ꯀꯟꯕꯤꯌꯨ; English letters "kanbiyu"
    anyForm('(?<![\\u0980-\\u09FF])কা?ন্?ব(?:ি|ী)(?:য়ু|য়ূ|য়ো)|ꯀꯟꯕꯤꯌꯨ|\\bkan ?bi ?(?:yu|you)\\b', 'i'),
    // "I fell": (ঐ) তুরে / তুখ্রে ("I tumbled"), লৈমায়দা তারে ("fell to the ground"); not তুরেল ("river"), and not
    // a bare তারে, which also means "I heard"; Meitei Mayek ꯑꯩ ꯇꯨꯔꯦ
    anyForm('(?<![\\u0980-\\u09FF])তু(?:রে|খ্রে|রক্লে)(?![\\u0980-\\u09FF])|লৈমায়দা তা(?:রে|খ্রে)|ꯑꯩ ꯇꯨꯔꯦ|\\bei tu(?:re|khre)\\b', 'i'),
    // "chest pain": থম্মোই নারি ("my heart hurts"), চেস্ট পেইন, বুকে ব্যথা; Meitei Mayek ꯊꯝꯃꯣꯏ ꯅꯥꯔꯤ
    anyForm(
      '(?:থম্মোই|থমোই|থম্মই|চেস্ট|চেষ্ট|বুক)(?:দা|গী|ে)? ?(?:য়াম্না |অকনবা |খুদক্তা |খরা )?(?:নারি|নারে|নাবা|পেইন|পেন|ব্যথা|ব্যাথা)' +
        '|ꯊꯝꯃꯣꯏ ꯅꯥꯔꯤ|\\b(?:thammoi|thamoi) na(?:ri|re)\\b',
      'i',
    ),
    // "can't breathe": থাওয়াই চিংবা ঙম্মদে ("I can't draw breath"), শ্বাস কষ্ট
    anyForm('(?:থাওয়াই|থাৱাই|থবাই|নুংশিত) (?:চিংবা|চংবা|লৌবা) ?(?:ঙম্মদ্রে|ঙম্মদে|ঙমদ্রে|ঙমদে)|(?:শ্বাস|স্বাস) ?কষ্ট|\\bthawai (?:chingba|changba) ngamd(?:r)?e\\b', 'i'),
    // "ambulance"; Meitei Mayek ꯑꯦꯝꯕꯨꯂꯦꯟꯁ
    anyForm('(?:অ্যা|এ্যা|এ|আ)ম্বুল(?:ে|্যা|া)ন্স|ꯑꯦꯝꯕꯨꯂꯦꯟꯁ|ambulance', 'i'),
  ],
  // ডাক্তর মোড অফ / লেপ্পিয়ু ("stop") / থিংবিয়ু ("stop it") / লোইশিনবিয়ু ("finish"); Meitei Mayek ꯗꯣꯛꯇꯔ ꯃꯣꯗ ꯑꯣꯐ
  doctorOff: [
    anyForm(
      '(?:ডাক্তর|ডাক্তার|ডক্টর|ডোক্টর|ডাক্টর|দাক্তর|দোক্টর)\\s*-?\\s*(?:মোড|মোড়|মোড্|মড)\\s*(?:অফ|বন্ধ|লেপ্প|থিং|লোইশিন|লোইহন)' +
        '|ꯗꯣꯛꯇꯔ\\s*ꯃꯣꯗ\\s*(?:ꯑꯣꯐ|ꯑꯣꯞ)',
    ),
  ],
}
