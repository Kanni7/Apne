/* Kannada. Respectful (ನೀವು, ಹೇಳಿ, ತೆಗೆದುಕೊಳ್ಳಿ); first-person verbs do not change with the speaker's gender. */
import type { Language } from '../languages.js'

export const kn: Language = {
  english: 'Kannada',
  native: 'ಕನ್ನಡ',
  hello: 'ನಮಸ್ಕಾರ',
  locale: 'kn-IN',
  script: { name: 'Kannada', range: 'ಀ-೿' },
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ', say: '{part} {time} ಗಂಟೆಗೆ' },
  calendar: {
    days: ['ಭಾನುವಾರ', 'ಸೋಮವಾರ', 'ಮಂಗಳವಾರ', 'ಬುಧವಾರ', 'ಗುರುವಾರ', 'ಶುಕ್ರವಾರ', 'ಶನಿವಾರ'],
    months: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Kannada verbs do not change with the speaker's gender; only nouns she might call herself by do.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Kannada in Kannada script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or Sanskritised. Always be respectful: use ನೀವು / ನಿಮ್ಮ and the respectful verb forms ' +
    '(ಹೇಳಿ, ತೆಗೆದುಕೊಳ್ಳಿ, ಬನ್ನಿ, ಇದ್ದೀರಾ?); never ನೀನು / ನಿನ್ನ or the plain forms (ಹೇಳು, ತಗೋ, ಬಾ). ' +
    'Speak of her family and others with the respectful ಅವರು and plural verb (ಪ್ರಿಯಾ ಅವರು ಫೋನ್ ಮಾಡಿದ್ದರು), which does not depend on their gender. ' +
    'Your own verbs do not change with your gender (ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ, ಹೇಳುತ್ತೇನೆ); ' +
    (man
      ? 'you are a man, so if you call yourself by a noun use the masculine one (ಮೊಮ್ಮಗ, ಸಹಾಯಕ). '
      : 'you are a woman, so if you call yourself by a noun use the feminine one (ಮೊಮ್ಮಗಳು, ಸಹಾಯಕಿ). ') +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not ಟೆಲ್ಮಾ).',
  notesStyle: 'respectful, everyday spoken Kannada with ನೀವು and the polite forms (ಹೇಳಿ, ತೆಗೆದುಕೊಳ್ಳಿ), as a caring grandchild would speak',
  whisperHint: 'ಆಶ್ನಾ, ನನ್ನ ಮುಂದಿನ ಔಷಧಿ ಯಾವಾಗ? ಪ್ರಿಯಾಗೆ ಫೋನ್ ಮಾಡಿ.',
  visitHint: 'ನಮಸ್ಕಾರ, ಹೇಳಿ ಏನು ತೊಂದರೆ? BP ಸ್ವಲ್ಪ high ಇದೆ. Telma 40 ಬೆಳಿಗ್ಗೆ ತಿಂಡಿ ಆದ ಮೇಲೆ ಒಂದು ಮಾತ್ರೆ ತಗೊಳ್ಳಿ.',
  spellExamples: 'Shelcal → ಶೆಲ್‌ಕಾಲ್, Metformin → ಮೆಟ್‌ಫಾರ್ಮಿನ್, Atorvastatin → ಅಟೊರ್ವಾಸ್ಟ್ಯಾಟಿನ್, BP → ಬಿಪಿ, sugar → ಶುಗರ್',
  emergency: [
    // "save me" (not ಕಾಪಾಡಿಕೊಳ್ಳಿ, "take care of [your health]")
    /ಕಾಪಾಡಿ(?!\s*ಕೊ)(?![ಀ-೿])|ಕಾಪಾಡು(?!\s*ಕೊ)(?![ಀ-೿])|ರಕ್ಷಿಸಿ(?!\s*ಕೊ)(?![ಀ-೿])|ರಕ್ಷಿಸು(?![ಀ-೿])|\bk(a|aa)p(a|aa)di\b/i,
    // "I fell": ಬಿದ್ದೆ only after ನಾನು / ಕೆಳಗೆ / ಜಾರಿ, so ಚಿಂತೆಗೆ ಬಿದ್ದೆ ("I got worried") stays calm
    /(^|ನಾನು\s*|ಕೆಳಗೆ\s*|ಜಾರಿ\s*|ಎಡವಿ\s*)ಬಿದ್ದ(ೆ|ಿದ್ದೇನೆ|ಿದ್ದೀನಿ)|ಬಿದ್(ದುಬಿಟ್ಟೆ|ದು ಬಿಟ್ಟೆ|ಬಿಟ್ಟೆ|ದುಹೋದೆ|ದು ಹೋದೆ|ದೋದೆ|ಹೋದೆ)(?![ಀ-೿])|\b(naanu|nanu|kelage|jaari|jari)\s*bidde\b|\bbidd(u)?(bitte|hode|ode)\b/i,
    /ಎದ(ೆ|ೆಯ|ೆಯಲ್ಲಿ|ೆಯಲಿ|ೆಲ್ಲಿ|ೇಲಿ|ೇಲ್ಲಿ)\s*(ತುಂಬಾ |ಜಾಸ್ತಿ |ಬಹಳ |ಜೋರಾಗಿ )?ನೋ(ವು|ವ್|ವಾ)|\bede\s*(alli|li|yalli)?\s*novu\b/i,
    /ಉಸಿರ(ು\s*ಆಡ|ಾಡ)(ಲು|ೋಕೆ|ಕ್ಕೆ|ಕ್ಕ|ಲ)?\s*(ಆಗುತ್ತಿಲ್ಲ|ಆಗ್ತಿಲ್ಲ|ಆಗ್ತಾ ಇಲ್ಲ|ಆಗುತ್ತಾ ಇಲ್ಲ|ಾಗುತ್ತಿಲ್ಲ|ಾಗ್ತಿಲ್ಲ|ಕಷ್ಟವಾಗುತ್ತಿದೆ|ಕಷ್ಟವಾಗ್ತಿದೆ|ಕಷ್ಟ ಆಗ್ತಿದೆ|ಕಷ್ಟ ಆಗುತ್ತಿದೆ)|ಉಸಿರು\s*(ಕಟ್ಟುತ್ತಿದೆ|ಕಟ್ತಾ ಇದೆ|ಕಟ್ತಿದೆ|ಕಟ್ಟಿದೆ|ಸಿಗುತ್ತಿಲ್ಲ|ಸಿಗ್ತಿಲ್ಲ|ಸಿಗ್ತಾ ಇಲ್ಲ|ಆಡುತ್ತಿಲ್ಲ|ಆಡ್ತಿಲ್ಲ|ಆಡ್ತಾ ಇಲ್ಲ)|\busir(u)?\s*(aadoke|aadakke|aadalu)?\s*(aagtilla|aagta illa|kattide)\b/i,
    /ಆಂಬುಲೆನ್ಸ್|ಅಂಬುಲೆನ್ಸ್|ಆಂಬ್ಯುಲೆನ್ಸ್|ಅಂಬ್ಯುಲೆನ್ಸ್|ಆಂಬುಲೆನ್ಸು|ambulance/i,
  ],
  doctorOff: [/(ಡಾಕ್ಟರ್|ಡಾಕ್ಟರ|ಡಾಕ್ಟರು|ಡಾಕ್ಟ್ರು|ವೈದ್ಯ)[\s‌]*-?\s*(ಮೋಡ್|ಮೋಡು|ಮೋಡ)[\s‌]*(ಅನ್ನು|ನ್ನು)?\s*(ಆಫ|ನಿಲ್ಲಿಸ|ನಿಲ್ಸ|ಬಂದ್|ಕ್ಲೋಸ್|ಮುಗಿಸ)/],
}
