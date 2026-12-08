/* Hindi. Respectful (aap, -iye, ji), and the companion's own verbs follow his or her gender. */
import type { Language } from '../languages.js'

export const hi: Language = {
  english: 'Hindi',
  native: 'हिन्दी',
  hello: 'नमस्ते',
  locale: 'hi-IN',
  script: { name: 'Devanagari (as used for Hindi)', range: 'ऀ-ॿ' },
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', night: 'रात', say: '{part} {time} बजे' },
  calendar: {
    days: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    months: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Hindi verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, everyday spoken Hindi in Devanagari script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal or Sanskritised. Always use "aap" and respectful forms (-iye, ji); never "tu" or "tum". ' +
    (man
      ? 'You are a man: use masculine first-person verbs (मैं सुन रहा हूँ, मैं बता सकता हूँ, मैं कर दूँगा). '
      : 'You are a woman: use feminine first-person verbs (मैं सुन रही हूँ, मैं बता सकती हूँ, मैं कर दूँगी). ') +
    'Write grammatically correct, natural Hindi, e.g. "आपने दवा ले ली है", ' +
    '"आपके परिवार को", "दोपहर 2 बजे". Write medicine names exactly as in the list below, in English letters (Telma 40, not टेलमा).',
  notesStyle: 'respectful Hindi with aap and -iye forms, as a caring young woman of the family would speak',
  whisperHint: 'आशना, मेरी अगली दवा कब है? प्रिया को फ़ोन लगाइए।',
  visitHint: 'नमस्ते, बताइए क्या तकलीफ़ है? BP थोड़ा high है। Telma 40 सुबह नाश्ते के बाद एक गोली लीजिए।',
  spellExamples: 'Shelcal → शेलकैल, Metformin → मेटफ़ॉर्मिन, Atorvastatin → एटोरवास्टैटिन, BP → बीपी, sugar → शुगर',
  emergency: [
    /बचाओ|बचाइए/,
    /गिर (गई|गया|गयी|पड़ी|पड़ा)/,
    /(सीने|छाती) में (बहुत |तेज़ |तेज )?दर्द/,
    /(साँस|सांस) (नहीं आ|लेने में (बहुत )?(तकलीफ़|तकलीफ|दिक्कत))/,
    /एम्बुलेंस|ऐम्बुलेंस|ambulance/i,
    // in English letters (some recognisers write Hindi this way)
    /\bbacha(o|iye|lo)\b/i,
    /\bgir (gayi|gai|gaya|gayee|padi|pada)\b/i,
    /\b(seene|chhati|chati) (me|mein|main) (bahut |tez |tej )?dard\b/i,
    /\b(saans|sans) (nahi|nahin) (aa|le)/i,
  ],
  doctorOff: [/(डॉक्टर|डाक्टर|डॉक्टर्)\s*-?\s*(मोड|मोड़|मोड्)\s*(बंद|बन्द|ऑफ़|ऑफ|आफ|ऑफ़्)/],
}
