/* Sindhi, in its Perso-Arabic letters (with Sindhi's own ڪ ڳ ڄ ٻ ڻ ٽ ڊ). Respectful (اوهان, the -يو / -جو forms), and
   the companion's own verbs follow his or her gender (ٻڌي رهي آهيان / ٻڌي رهيو آهيان). Premium only: no Sarvam voice
   reads these letters, so each line is rewritten in Devanagari for the Hindi voice. */
import type { Language } from '../languages.js'

export const sd: Language = {
  english: 'Sindhi',
  native: 'سنڌي',
  hello: 'سلام',
  locale: 'sd-IN',
  script: { name: 'Sindhi (Perso-Arabic letters)', range: '؀-ۿݐ-ݿﭐ-﷿ﹰ-ﻼ' },
  rtl: true,
  premiumOnly: true,
  fallback: 'hi',
  // Sindhi ends a sentence with the Latin full stop (Urdu's ۔ is not used), with the Arabic comma ، and question mark ؟.
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'صبح', afternoon: 'منجهند', evening: 'شام', night: 'رات', say: '{part} جو {time} وڳي' },
  calendar: {
    days: ['آچر', 'سومر', 'اڱارو', 'اربع', 'خميس', 'جمعو', 'ڇنڇر'],
    months: ['جنوري', 'فيبروري', 'مارچ', 'اپريل', 'مئي', 'جون', 'جولاءِ', 'آگسٽ', 'سيپٽمبر', 'آڪٽوبر', 'نومبر', 'ڊسمبر'],
    long: '{month} {day}, {weekday}',
    short: '{month} {day}',
  },
  // Sindhi verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Sindhi in the Sindhi Perso-Arabic script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or heavily Persianised. Use Sindhi spelling and letters (ڪ for k, ک for kh, ڳ ڄ ٻ ڻ ٽ ڊ), ' +
    'the Arabic comma ، and question mark ؟. Always be respectful: use "اوهان" (your: "اوهان جو / جي") and the polite plural ' +
    'forms (ڪريو، ڏسو، ويهو، وٺو; gently "وٺجو، ويهجو"); never the informal "تون" or singular commands (ڪر، ڏس، وٺ). ' +
    'Avoid verb forms that would guess her gender ("اوهان ٺيڪ آهيو" and "اوهان دوا وٺي ڇڏي آهي" are safe). ' +
    (man
      ? 'You are a man: use masculine first-person verbs (مان ٻڌي رهيو آهيان، مان ٻڌائيندس، مان لکندس). '
      : 'You are a woman: use feminine first-person verbs (مان ٻڌي رهي آهيان، مان ٻڌائينديس، مان لکنديس). ') +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not in Sindhi letters).',
  notesStyle: 'simple, respectful Sindhi with اوهان and the polite -يو / -جو forms, as a caring young woman of the family would speak',
  whisperHint: 'آشنا، منهنجي ايندڙ دوا ڪڏهن آهي؟ پريا کي فون ڪريو.',
  visitHint: 'سلام، ٻڌايو ڇا تڪليف آهي؟ BP ٿورو high آهي. Telma 40 صبح جو ناشتي کانپوءِ هڪ گوري وٺجو.',
  voice: { as: 'hi-IN', rewrite: 'Devanagari' },
  emergency: [
    // "Save me!" (also past "X saved me", so a native speaker should confirm the risk is acceptable)
    /مون\s*کي\s*بچا(يو|ءِ|ئو)|بچايو[\s،,!؟.]+بچايو|بچائو/,
    // "I fell": first-person forms only (ڪري پيس / پيئس / پئيس, آئون ڪري پيو, مان ڪري پئي at the start of a sentence)
    /ڪِ?ري\s+(پيس|پيئس|پئيس)(?![؀-ۿ])|(آئون|آءٌ|آءُ)\s+(هيٺ\s+|اوچتو\s+)?ڪِ?ري\s+(پيو|پئي)|(^|[.،,؟!]\s*)مان\s+(هيٺ\s+|اوچتو\s+)?ڪِ?ري\s+(پيو|پئي)|ڪِ?ري\s+(پيو|پئي)\s+آهيان/,
    // "Chest pain"
    /(ڇاتي(ءَ|ء)?|سيني|سينو|سينه)\s*(۾|جو|تي)?\s*((ڏاڍو|ڏاڍي|تمام|سخت|گهڻو|وڏو)\s*)*(سور|درد)/,
    // "I can't breathe"
    /(ساهه?|سانس)\s*(نه\s*ٿو|نٿو|نه\s*ٿي|نٿي)\s*(اچي|کڄي|کڻي|وٺي)|(ساهه?|سانس)\s*(کڻي|وٺي)\s*(نه\s*ٿو|نٿو|نه\s*ٿي|نٿي)\s*سگه|(ساهه?|سانس)\s*(کڻڻ|وٺڻ)\s*۾\s*((ڏاڍي|سخت|وڏي|تمام)\s*)?(تڪليف|ڏکيائي|مشڪل)/,
    /(ا|آ|اي|ای)مب(ي|ی)?(و|يو)?ل(ي|ی)?نس|ambulance/i,
  ],
  doctorOff: [/[ڊڈد]ا[ڪک][ٽٹت]ر\s*-?\s*مو[ڊڈد]\s*(بند|آف|اف|ختم)/],
}
