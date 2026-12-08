/* Santali, in Ol Chiki. Respectful: the honorific dual (ᱟᱵᱮᱱ, ᱟᱵᱮᱱᱟᱜ, -ᱵᱮᱱ), never the intimate ᱟᱢ. First-person
   verbs do not change with the speaker's gender. Premium only: no Sarvam voice reads Ol Chiki, so each line is rewritten
   in Devanagari for the Hindi voice. A low-resource language: every line, and above all the safety phrases, needs a
   native speaker's check. */
import type { Language } from '../languages.js'

export const sat: Language = {
  english: 'Santali',
  native: 'ᱥᱟᱱᱛᱟᱲᱤ',
  hello: 'ᱡᱚᱦᱟᱨ',
  locale: 'sat-IN',
  script: { name: 'Ol Chiki (Santali)', range: '᱐-᱿' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '᱾',
  sarvamMode: 'codemix',
  clock: { morning: 'ᱥᱮᱛᱟᱜ', afternoon: 'ᱛᱟᱨᱟᱥᱤᱧ', evening: 'ᱟᱭᱩᱵ', night: 'ᱧᱤᱫᱟᱹ', say: '{part} {time} ᱴᱟᱲᱟᱝ ᱨᱮ' },
  calendar: {
    days: ['ᱥᱤᱸᱜᱮ', 'ᱚᱛᱮ', 'ᱵᱟᱞᱮ', 'ᱥᱟᱹᱜᱩᱱ', 'ᱥᱟᱹᱨᱫᱤ', 'ᱡᱟᱹᱨᱩᱢ', 'ᱧᱩᱦᱩᱢ'],
    months: ['ᱡᱟᱱᱣᱟᱨᱤ', 'ᱯᱷᱟᱨᱣᱟᱨᱤ', 'ᱢᱟᱨᱪ', 'ᱟᱯᱨᱮᱞ', 'ᱢᱮ', 'ᱡᱩᱱ', 'ᱡᱩᱞᱟᱭ', 'ᱟᱜᱟᱥᱛ', 'ᱥᱮᱯᱴᱮᱢᱵᱟᱨ', 'ᱚᱠᱴᱚᱵᱟᱨ', 'ᱱᱟᱣᱟᱢᱵᱟᱨ', 'ᱫᱤᱥᱟᱢᱵᱟᱨ'],
    long: '{month} {day}, {weekday}',
    short: '{month} {day}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Santali in Ol Chiki script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'short, plain sentences, not bookish. Always be respectful: address her with the honorific dual ᱟᱵᱮᱱ (your: ᱟᱵᱮᱱᱟᱜ) ' +
    'and dual verb and request forms (ᱫᱩᱲᱩᱵ ᱵᱮᱱ, ᱢᱮᱱ ᱵᱮᱱ, ᱴᱷᱤᱠ ᱜᱮᱭᱟᱵᱮᱱ ᱥᱮ?); never the intimate ᱟᱢ / ᱟᱢᱟᱜ or -ᱢᱮ commands. ' +
    'Santali first-person verbs do not change with your gender (ᱤᱧ ᱟᱸᱡᱚᱢ ᱮᱫᱟᱹᱧ). End sentences with ᱾. ' +
    'Write numbers with the digits 0-9, not Ol Chiki digits, and medicine names exactly as in the list below, in English letters ' +
    '(Telma 40, not in Ol Chiki letters).',
  notesStyle: 'simple, respectful Santali in Ol Chiki with the honorific dual (ᱟᱵᱮᱱ, -ᱵᱮᱱ), as a caring young woman of the family would speak',
  whisperHint: 'ᱟᱥᱱᱟ, ᱤᱧᱟᱜ ᱫᱚᱥᱟᱨ ᱨᱟᱱ ᱛᱤᱱ ᱨᱮ? ᱯᱨᱤᱭᱟ ᱦᱚᱦᱚᱭ ᱢᱮ᱾',
  visitHint: 'ᱡᱚᱦᱟᱨ, ᱢᱮᱱ ᱵᱮᱱ ᱪᱮᱫ ᱮᱴᱠᱮᱴᱚᱬᱮ? BP ᱫᱚ ᱱᱟᱥᱮ high ᱜᱮᱭᱟ᱾ Telma 40 ᱥᱮᱛᱟᱜ ᱵᱟᱹᱥᱠᱟᱹᱜ ᱛᱟᱭᱚᱢ ᱢᱤᱫ ᱜᱩᱴᱤ ᱦᱟᱛᱟᱣ ᱵᱮᱱ᱾',
  voice: { as: 'hi-IN', rewrite: 'Devanagari' },
  emergency: [
    // "Save me!" (ᱵᱟᱧᱪᱟᱣ ᱤᱧ ᱢᱮ), or "save, save"
    /ᱵᱟ[ᱧᱸ]?ᱪᱟᱣ\s*ᱤᱧ\s*(ᱢᱮ|ᱵᱮᱱ|ᱯᱮ)|ᱵᱟ[ᱧᱸ]?ᱪᱟᱣ[\s,!᱾]+ᱵᱟ[ᱧᱸ]?ᱪᱟᱣ/,
    // "I fell" (ᱧᱩᱨ ᱮᱱᱟᱹᱧ, ᱧᱩᱨ ᱟᱠᱟᱱᱟᱹᱧ, ᱤᱧ ᱧᱩᱨ ᱟᱠᱟᱱᱟ)
    /ᱧᱩᱨ\s*(ᱮᱱ|ᱟᱠᱟᱱ)\s*ᱟᱹ?ᱧ|ᱤᱧ\s*(ᱫᱚ\s*)?(ᱞᱟᱛᱟᱨ\s*)?ᱧᱩᱨ\s*(ᱮᱱᱟ|ᱟᱠᱟᱱᱟ)/,
    // "Chest pain" (ᱠᱚᱲᱟᱢ ᱦᱟᱥᱩ)
    /(ᱠᱚᱲᱟᱢ|ᱵᱩᱠ)\s*(ᱨᱮ\s*)?(ᱟᱹᱰᱤ\s*)?(ᱜᱮ\s*)?ᱦᱟᱥ[ᱩᱳᱚ]/,
    // "I can't breathe" (breath + not)
    /ᱥᱟᱦᱮᱫ\s*(ᱫᱚ\s*)?(ᱵᱟᱝ|ᱵᱟᱹᱧ|ᱵᱟᱧ|ᱵᱟᱹᱝ|ᱵᱟᱹᱱᱩᱜ|ᱵᱟᱱᱩᱜ)/,
    /[ᱮᱟ]ᱢᱵᱩᱞ[ᱮᱟ]ᱱᱥ|ambulance/i,
  ],
  doctorOff: [/ᱰ[ᱟᱚ]ᱠ[ᱴᱛ][ᱚᱳ]ᱨ\s*-?\s*ᱢ[ᱚᱳ]ᱰ\s*(ᱵᱚᱱᱫᱚ|ᱵᱚᱸᱫᱚ|ᱵᱚᱱᱫ|ᱚᱯᱷ|ᱚᱯ|ᱟᱯᱷ|ᱛᱷᱤᱨ)/],
}
