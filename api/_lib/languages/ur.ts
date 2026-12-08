/* Urdu, as spoken in India. Respectful (آپ, -iye: بتائیے، لیجیے), and the companion's own verbs follow his or her
   gender (سن رہی ہوں / سن رہا ہوں). Sarvam has no voice that reads Urdu letters, so each line is rewritten in
   Devanagari for the Hindi voice before it is spoken. */
import type { Language } from '../languages.js'

/* Arabic-script letters, so a phrase is not matched inside a longer word ("اگر گیا" is not "گر گیا"). Written as a
   character class, not a lookbehind, which older iPhones cannot parse. */
const NOT_LETTER = '(?:^|[^\\u0600-\\u06FF])'

export const ur: Language = {
  english: 'Urdu',
  native: 'اردو',
  hello: 'آداب',
  locale: 'ur-IN',
  script: { name: 'Urdu (Perso-Arabic letters)', range: '؀-ۿݐ-ݿﭐ-﷿ﹰ-ﻼ' },
  rtl: true,
  premiumOnly: true,
  fallback: 'hi',
  stop: '۔',
  sarvamMode: 'codemix',
  clock: { morning: 'صبح', afternoon: 'دوپہر', evening: 'شام', night: 'رات', say: '{part} {time} بجے' },
  calendar: {
    days: ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'],
    months: ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'],
    long: '{weekday}، {day} {month}',
    short: '{day} {month}',
  },
  // Urdu verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Urdu as it is spoken in India, in Urdu (Perso-Arabic) script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or heavily Persianised. Always use "آپ" and the respectful forms (بتائیے، لیجیے، کیجیے، جی); never "تم" or "تو". ' +
    (man
      ? 'You are a man: use masculine first-person verbs (میں سن رہا ہوں، میں بتا سکتا ہوں، میں کر دوں گا). '
      : 'You are a woman: use feminine first-person verbs (میں سن رہی ہوں، میں بتا سکتی ہوں، میں کر دوں گی). ') +
    'Write grammatically correct, natural Urdu, e.g. "آپ نے دوا لے لی ہے"، "آپ کے گھر والوں کو"، "دوپہر 2 بجے". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not ٹیلما).',
  notesStyle: 'respectful everyday Urdu with آپ and the -iye forms (لیجیے، کیجیے), as a caring young woman of the family would speak',
  whisperHint: 'آشنا، میری اگلی دوا کب ہے؟ پریا کو فون لگائیے۔',
  visitHint: 'آداب، بتائیے کیا تکلیف ہے؟ BP تھوڑا high ہے۔ Telma 40 صبح ناشتے کے بعد ایک گولی لیجیے۔',
  voice: { as: 'hi-IN', rewrite: 'Devanagari' },
  emergency: [
    // "save me": not the noun بچاؤ ("protection", as in "سردی سے بچاؤ کے لیے") nor "بچاؤں" ("that I save")
    /مجھے بچا|بچائیے|بچایئے|بچا[ؤو](?!ں|\s*(?:کے|کی|کا|کیسے|کر))/,
    // "I fell" / "I have fallen", not "the glass fell"
    new RegExp(`${NOT_LETTER}(?:میں (?:نیچے |زمین پر |فرش پر )?گر (?:گئی|گیا|گئ|پڑی|پڑا)|گر (?:گئی|گیا|گئ|پڑی|پڑا) ہوں)`),
    new RegExp(`${NOT_LETTER}(?:سینے|چھاتی) (?:میں|کا|کی) (?:بہت |تیز |زور کا |شدید )?درد`),
    /سانس (?:نہیں آ|نہیں لے پا|نہیں لی جا|لینے میں (?:بہت )?(?:تکلیف|دقت|مشکل|دشواری)|رک رہی|اکھڑ رہی)/,
    /ای?مبولی?نس|ambulance/i,
  ],
  doctorOff: [/(?:ڈاکٹر|ڈاکٹڑ|ڈکٹر)\s*-?\s*(?:موڈ|مود)\s*(?:بند|آف|اف|ختم)/],
}
