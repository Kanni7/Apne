/* English. The companion speaks simple, warm Indian English. */
import type { Language } from '../languages.js'

export const en: Language = {
  english: 'English',
  native: 'English',
  hello: 'Hello',
  locale: 'en-IN',
  script: null,
  stop: '.',
  sarvamMode: 'codemix',
  clock: null,
  manners: () => 'Reply in simple, warm Indian English with short, common words.',
  notesStyle: 'warm and simple',
  whisperHint: 'Aashna, when is my next medicine? Please call Priya.',
  visitHint: 'Good morning. Your BP is a little high. Take Telma 40, one tablet after breakfast.',
  emergency: [
    /\bi (have |just )?fall(en)?\b|\bi fell\b|\bfallen down\b/i,
    /\bchest pain\b|\bpain in my chest\b/i,
    /\bcan'?t breathe\b|\bcannot breathe\b|\bunable to breathe\b/i,
    /\bsave me\b|\bcall (an )?ambulance\b/i,
  ],
  doctorOff: [/(stop|end|close)\s+(the\s+)?doctor\s*-?\s*mode/i],
}
