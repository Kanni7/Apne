/* Punjabi, in Gurmukhi. Respectful (ਤੁਸੀਂ, ਜੀ and the plural forms, never ਤੂੰ), and the companion's own verbs follow his
   or her gender (ਸੁਣ ਰਹੀ ਹਾਂ / ਸੁਣ ਰਿਹਾ ਹਾਂ, ਦੱਸ ਦਿਆਂਗੀ / ਦਿਆਂਗਾ). */
import type { Language } from '../languages.js'

export const pa: Language = {
  english: 'Punjabi',
  native: 'ਪੰਜਾਬੀ',
  hello: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
  locale: 'pa-IN',
  script: { name: 'Gurmukhi (Punjabi)', range: '਀-੿' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'ਸਵੇਰੇ', afternoon: 'ਦੁਪਹਿਰ', evening: 'ਸ਼ਾਮ', night: 'ਰਾਤ', say: '{part} {time} ਵਜੇ' },
  calendar: {
    days: ['ਐਤਵਾਰ', 'ਸੋਮਵਾਰ', 'ਮੰਗਲਵਾਰ', 'ਬੁੱਧਵਾਰ', 'ਵੀਰਵਾਰ', 'ਸ਼ੁੱਕਰਵਾਰ', 'ਸ਼ਨੀਵਾਰ'],
    months: ['ਜਨਵਰੀ', 'ਫ਼ਰਵਰੀ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈਲ', 'ਮਈ', 'ਜੂਨ', 'ਜੁਲਾਈ', 'ਅਗਸਤ', 'ਸਤੰਬਰ', 'ਅਕਤੂਬਰ', 'ਨਵੰਬਰ', 'ਦਸੰਬਰ'],
    long: '{weekday}, {day} {month}',
    short: '{month} {day}',
  },
  // Punjabi verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Punjabi in Gurmukhi script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish, Sanskritised or Persianised, and not Hindi words written in Gurmukhi letters. Always be respectful: ' +
    'use "ਤੁਸੀਂ" / "ਤੁਹਾਡਾ" with plural verbs and a warm "ਜੀ" (ਦੱਸੋ ਜੀ, ਲਓ ਜੀ, ਬੈਠੋ ਜੀ); never "ਤੂੰ" / "ਤੇਰਾ" or the singular ' +
    'commands (ਦੱਸ, ਲੈ, ਬੈਠ). ' +
    (man
      ? 'You are a man: use masculine first-person verbs (ਮੈਂ ਸੁਣ ਰਿਹਾ ਹਾਂ, ਮੈਂ ਦੱਸ ਸਕਦਾ ਹਾਂ, ਮੈਂ ਕਰ ਦਿਆਂਗਾ). '
      : 'You are a woman: use feminine first-person verbs (ਮੈਂ ਸੁਣ ਰਹੀ ਹਾਂ, ਮੈਂ ਦੱਸ ਸਕਦੀ ਹਾਂ, ਮੈਂ ਕਰ ਦਿਆਂਗੀ). ') +
    'Write grammatically correct, natural Punjabi, e.g. "ਤੁਸੀਂ ਦਵਾਈ ਲੈ ਲਈ ਹੈ", "ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਨੂੰ", "ਦੁਪਹਿਰ 2 ਵਜੇ". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not ਟੈਲਮਾ).',
  notesStyle: 'respectful Punjabi with ਤੁਸੀਂ, ਜੀ and the plural forms, as a caring young woman of the family would speak',
  whisperHint: 'ਆਸ਼ਨਾ, ਮੇਰੀ ਅਗਲੀ ਦਵਾਈ ਕਦੋਂ ਹੈ? ਪ੍ਰਿਆ ਨੂੰ ਫ਼ੋਨ ਲਗਾਓ।',
  visitHint: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ, ਦੱਸੋ ਕੀ ਤਕਲੀਫ਼ ਹੈ? BP ਥੋੜ੍ਹਾ high ਹੈ। Telma 40 ਸਵੇਰੇ ਨਾਸ਼ਤੇ ਤੋਂ ਬਾਅਦ ਇੱਕ ਗੋਲੀ ਲਓ।',
  // Gurmukhi is written with and without the addak (ਡਿੱਗ / ਡਿਗ) and the nukta (ਫ਼ / ਫ), so both are matched.
  emergency: [
    // not ਬਚਾਉਣ / ਬਚਾਉਂਦੇ ("to save", as in money)
    /ਬਚਾ(ਓ|ਉ)(?![ਣਂੰਦ])|ਬਚਾਇ(ਓ|ਉ)|ਮੈਨੂੰ ਬਚਾ/,
    // "I fell" only with ਮੈਂ or ਹਾਂ: "ਡਿੱਗ ਪਈ" alone is also a dropped cup or a fallen wall.
    /ਮੈਂ? (ਤਾਂ )?(ਥੱਲੇ |ਹੇਠਾਂ )?ਡਿੱ?ਗ (ਪਈ|ਪਿਆ|ਗਈ|ਗਿਆ)|ਡਿੱ?ਗ (ਪਈ|ਪਿਆ|ਗਈ|ਗਿਆ) ਹਾਂ/,
    /(ਛਾਤੀ|ਸੀਨੇ|chest) ?(ਵਿੱ?ਚ |['’]?ਚ |ਵਿਚ )?(ਬਹੁਤ |ਤੇ[ਜਜ਼]਼? |ਜ਼ੋਰ ਦਾ )?(ਦਰਦ|ਪੀੜ|ਦੁਖ|pain)/i,
    /ਸਾਹ (ਨਹੀਂ?|ਨੀ) (ਆ|ਲਿਆ|ਲੈ)|ਸਾਹ ਲੈਣ (ਵਿੱ?ਚ |['’]?ਚ )?(ਬਹੁਤ )?(ਤਕਲੀ|ਔਖ|ਮੁਸ਼|ਦਿੱ?ਕਤ)|ਸਾਹ ਔਖਾ|ਸਾਹ ਘੁੱ?ਟ/,
    /(ਐ|ਏ)(ਂ|ੰ|ਮ)?ਬ(ੂ|ੁ)ਲੈ(ਂ|ੰ)?ਸ|ambulance/i,
  ],
  // All-English "doctor mode off" is English's to hear (it is always listened for); here, mixes like "ਡਾਕਟਰ mode off".
  doctorOff: [
    /(ਡਾਕਟਰ|ਡਾਕਦਾਰ)\s*-?\s*(ਮੋਡ|ਮੌਡ|mode|mod)\s*(ਬ[ੰਂ]ਦ|ਆ[ਫਫ਼]|ਔ[ਫਫ਼]|ਸਟਾਪ|off|band|stop)(?![a-z])/i,
  ],
}
