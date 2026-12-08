/* Kashmiri (Koshur), in Perso-Arabic letters with its vowel marks. Respectful (تۄہہِ, the -iv forms: کٔرِو، وَنِو),
   and the companion's own present-tense verbs follow his or her gender (بہٕ چھیس بوزان / بہٕ چھُس بوزان). Sarvam has
   no Kashmiri voice and none that reads these letters, so each line is rewritten in Devanagari for the Hindi voice.
   Needs a native speaker's check, above all the safety phrases below. */
import type { Language } from '../languages.js'

/* Speech-to-text may write Kashmiri with or without its vowel marks, so the phrases below allow any marks between
   letters. NOT_LETTER keeps a phrase from matching inside a longer word; a character class, not a lookbehind, which
   older iPhones cannot parse. */
const M = '\\p{M}*'
const NOT_LETTER = '(?:^|[^\\u0600-\\u06FF])'
/** پیوٚس / پیٚیس: "I fell" (a man / a woman). */
const FELL = `پ${M}[یٮۍ]${M}[یوےۍ]${M}س(?!\\p{L})`
/** بۄن: down. */
const DOWN = `ب${M}[ۄو]${M}ن`

export const ks: Language = {
  english: 'Kashmiri',
  native: 'کٲشُر',
  hello: 'آداب',
  locale: 'ks-IN',
  script: { name: 'Kashmiri (Perso-Arabic letters)', range: '؀-ۿݐ-ݿﭐ-﷿ﹰ-ﻼ' },
  rtl: true,
  premiumOnly: true,
  fallback: 'hi',
  // Kashmiri in Perso-Arabic letters ends a sentence with the Urdu full stop.
  stop: '۔',
  sarvamMode: 'codemix',
  clock: { morning: 'صُبحن', afternoon: 'دۄپہرس', evening: 'شامس', night: 'راتس', say: '{part} {time} بجہٕ' },
  calendar: {
    days: ['اَتھوار', 'ژٔندرٕروار', 'بۆموار', 'بودوار', 'برؠسوار', 'جُمہ', 'بٹوار'],
    months: ['جنؤری', 'فرؤری', 'مارٕچ', 'اپریل', 'مئی', 'جوٗن', 'جوٗلایی', 'اگست', 'ستمبر', 'اکتوٗبر', 'نومبر', 'دسمبر'],
    long: '{weekday}, {month} {day}',
    short: '{month} {day}',
  },
  // Kashmiri present-tense verbs agree with the speaker (چھُس / چھیس), so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Kashmiri (Koshur) in Kashmiri Perso-Arabic script with its usual vowel marks, the way a caring ${man ? 'grandson' : 'granddaughter'} talks to a grandparent; ` +
    'not formal, not Urdu, not heavily Persianised. Always be respectful: address her with the respectful تۄہہِ and تُہُنٛد / تُہٕنٛز ("your"), ' +
    'and the respectful verb forms (کٔرِو، وَنِو، بِہِو، چھِو); never the familiar ژٕ or چون. ' +
    (man
      ? 'You are a man: use masculine first-person forms (بہٕ چھُس بوزان، بہٕ چھُس ٹھیک), never the feminine چھیس. '
      : 'You are a woman: use feminine first-person forms (بہٕ چھیس بوزان، بہٕ چھیس ٹھیک), never the masculine چھُس. ') +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not in Kashmiri letters).',
  notesStyle: 'respectful everyday Kashmiri with تۄہہِ and the -iv forms (کٔرِو، وَنِو), as a caring young woman of the family would speak',
  whisperHint: 'آشنا، میٲنۍ بیٚیہِ دَوا کَر چھےٚ؟ پریایہِ کٔرِو فون۔',
  visitHint: 'آداب، وَنِو کیاہ تکلیف چھےٚ؟ BP چھُ کینٛہہ high۔ Telma 40 کھیِو صُبحن ناشتس پَتہٕ اَکھ گولی۔',
  voice: { as: 'hi-IN', rewrite: 'Devanagari' },
  emergency: [
    // "save me" (بچٲوِو, بچاو, and the Urdu بچاؤ), not the noun بچاو ("protection") nor بچاؤں ("that I save")
    new RegExp(`بچ${M}[اٲ]${M}و${M}و|بچا[ؤو](?![ںو]|\\p{M}|\\s*(?:کے|کی|کا|کیسے|کر|ہُنٛد|ہند|خٲطر|خاطر))|مجھے بچا|بچائیے|بچایئے`, 'u'),
    // "I fell" (بہٕ پیوٚس / بہٕ پیٚیس, بۄن پیوٚس), and the Urdu "میں گر گئی"
    new RegExp(
      `${NOT_LETTER}(?:(?:بہ${M}|${DOWN})\\s+${FELL}|${FELL}\\s+${DOWN}(?!\\p{L})|میں (?:نیچے )?گر (?:گئی|گیا|پڑی|پڑا)|گر (?:گئی|گیا|پڑی|پڑا) ہوں)`,
      'u',
    ),
    // chest pain: سیٖنس منٛز دۄد, and the Urdu سینے میں درد
    new RegExp(
      `${NOT_LETTER}(?:س${M}ی${M}ن${M}[سہے]${M}|چھاتی)\\s*(?:م${M}ن${M}ز${M}|میں|کا|کی|ک${M}س)?\\s*(?:سیٹھا |بہت |تیز |شدید )?(?:د${M}[ۄو]${M}د(?!ھ)|درد)`,
      'u',
    ),
    // can't breathe: شہہ چھُنہٕ یِوان, and the Urdu سانس نہیں آ رہی
    new RegExp(
      `${NOT_LETTER}ش${M}ہ${M}ہ?${M}\\s+چھ${M}[ےی]?${M}\\s*ن${M}ہ${M}\\s+ی${M}و${M}ا${M}ن|سانس (?:نہیں آ|نہیں لے پا|نہیں لی جا|لینے میں (?:بہت )?(?:تکلیف|دقت|مشکل))`,
      'u',
    ),
    /ای?مبولی?نس|ambulance/i,
  ],
  doctorOff: [new RegExp(`ڈ${M}[اٲ]?${M}ک${M}ٹ${M}[رڑ]${M}\\s*-?\\s*م${M}[وۆۄ]${M}[ڈد]${M}\\s*(?:ب${M}ن${M}د|[آا]${M}ف|ختم)`, 'u')],
}
