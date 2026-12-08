/* Maithili, as spoken in Mithila. Respectful (अहाँ, and अपने to the doctor, with the honorific forms: कहू, करू, लिअ);
   first-person verbs do not change with the speaker's gender (हम सुनि रहल छी). Premium only: Sarvam has no Maithili
   voice, so its Hindi voice reads it. */
import type { Language } from '../languages.js'

// ड, ड़ (either way it is typed) or ड़: speech-to-text writes ड़ both ways, and sometimes without the dot.
const D = '(?:ड़|ड़?)'

export const mai: Language = {
  english: 'Maithili',
  native: 'मैथिली',
  hello: 'प्रणाम',
  locale: 'mai-IN',
  script: { name: 'Devanagari (as used for Maithili)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'भोर', afternoon: 'दुपहर', evening: 'साँझ', night: 'राति', say: '{part} {time} बजे' },
  calendar: {
    days: ['रवि दिन', 'सोम दिन', 'मंगल दिन', 'बुध दिन', 'बृहस्पति दिन', 'शुक्र दिन', 'शनि दिन'],
    months: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्तूबर', 'नवंबर', 'दिसंबर'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Maithili verbs mark respect, not the speaker's gender, so Beta and Karan speak the same lines.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Maithili in Devanagari script, as it is spoken in Mithila (Darbhanga, Madhubani), the way a caring ${man ? 'grandson' : 'granddaughter'} talks to an elder; ` +
    'not formal, Sanskritised or Persianised, and not Hindi: use Maithili words and verbs (अछि, छी, छथि, नहि, सेहो, कने, एखन, हमर, अहाँक, दबाइ), ' +
    'not Hindi ones (है, हैं, नहीं, भी, अभी, मेरा, आपका). ' +
    'Always be respectful: call her अहाँ / अहाँक (or the higher अपने / अपनेक) with the honorific verb forms ' +
    '(कहू, करू, देखू, लिअ, दिअ, बैसू; अहाँ कहलहुँ; अहाँ लेब); never तों / तोहर or their plain forms (कह, करह, ले). ' +
    'First-person verbs are the same for a woman and a man (हम सुनि रहल छी, हम कहि देब, हम लिखि लेलहुँ). ' +
    'Write grammatically correct, natural Maithili, e.g. "अहाँ दबाइ लऽ लेलहुँ", "अहाँक परिवारकेँ", "दुपहर 2 बजे". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful everyday Maithili with अहाँ and the honorific forms (करू, लिअ), as a caring young person of the family would speak; not Hindi',
  whisperHint: 'आशना, हमर अगिला दबाइ कखन अछि? प्रियाकेँ फोन लगा दिअ।',
  visitHint: 'प्रणाम, कहू की तकलीफ अछि? BP कनेक high अछि। Telma 40 भोरमे जलखैक बाद एकटा गोली लिअ।',
  voice: { as: 'hi-IN' },
  emergency: [
    // "save me": बचाउ, बचाऊ, हमरा बचा लिअ (and Hindi बचाओ)
    /बचाउ|बचाऊ|बचाओ|हमरा ?(केँ|कें|के)? ?बचा|\bbacha(o|u)\b/i,
    // "I fell / I have fallen": खसि पड़लहुँ, खसि गेलौं, खसलहुँ (and गिर गेलहुँ, Hindi गिर गई)
    new RegExp(
      `खस(ि|ी)? ?(प${D}(लहुँ|लहूँ|लौं|लौँ|लहु)|गेलहुँ|गेलहूँ|गेलौं|गेलौँ)|खसलहुँ|खसलहूँ|खसलौं|खसलौँ|` +
        `गिर(ि)? ?(प${D}(लहुँ|लहूँ|लौं|लौँ)|गेलहुँ|गेलहूँ|गेलौं|गेलौँ)|गिर (गई|गयी|गया|प${D}ी|प${D}ा)`,
    ),
    // "chest pain": छातीमे दर्द, छाती बथा रहल अछि
    new RegExp(`छाती ?(मे|में|मेँ)? ?(बड्ड |बहुत |ब${D} |खूब |जोर |तेज |तेज़ )?(दर्द|दरद|पी${D}ा|बथ|दुख)`),
    // "can't breathe": साँस नहि आबि रहल, साँस लेबामे दिक्कत, दम घुटि रहल (not सास: in Maithili that is mother-in-law)
    /(साँस|सांस) (नहि|नै|नइ|नहिं|नहीं|नही|नञि) (आ|ल)|(साँस|सांस) ले\S* ?(मे |में )?(बड्ड |बहुत )?(दिक्कत|तकलीफ|परेशानी|कष्ट)|दम घुट/,
    // "ambulance"
    /(ए|ऐ)(म्|ं)बुल(े|ा)(न्|ं)स|ambulance/i,
  ],
  doctorOff: [new RegExp(`(डाक्टर|डॉक्टर|डक्टर|डाक्टर्)\\s*-?\\s*मो${D}्?\\s*(बन्न|बन्द|बंद|ऑफ|ऑफ़|आफ|अफ|रोकू|रोक)`)],
}
