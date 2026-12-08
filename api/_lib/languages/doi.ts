/* Dogri (Jammu). Premium only: Sarvam hears it, and its Hindi voice reads it (same Devanagari letters). Respectful
   (तुस / तुसें / तुंदा, जी, the -ओ forms), and the companion's own verbs follow his or her gender. */
import type { Language } from '../languages.js'

export const doi: Language = {
  english: 'Dogri',
  native: 'डोगरी',
  hello: 'नमस्ते',
  locale: 'doi-IN',
  script: { name: 'Devanagari (as used for Dogri)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'hi',
  voice: { as: 'hi-IN' },
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'सवेरे', afternoon: 'दपैह्रीं', evening: 'संझां', night: 'रातीं', say: '{part} {time} बजे' },
  calendar: {
    days: ['ऐतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बीरबार', 'शुक्रबार', 'शनिबार'],
    months: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मेई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्तूबर', 'नवंबर', 'दिसंबर'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Dogri verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Dogri, as it is spoken in Jammu, in Devanagari script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not Hindi, and not formal or Sanskritised: use Dogri words and grammar (ऐ, न, आं, ओ; गी, च, कन्नै, आस्तै, थमां; नेईं, हुन, फ्ही, किश, बी). ' +
    'Always be respectful: use तुस / तुसें / तुंदा with जी and the respectful verb forms (तुस ठीक ओ?, दस्सो जी, लैओ, करो); never तूं, तुगी or तेरा. ' +
    (man
      ? 'You are a man: use masculine first-person verbs (मैं सुना करदा आं, मैं दस्सी सकदा आं, मैं लिखी नेईं सकेआ). '
      : 'You are a woman: use feminine first-person verbs (मैं सुना करदी आं, मैं दस्सी सकदी आं, मैं लिखी नेईं सकी). ') +
    'Write natural Dogri, e.g. "तुसें दुआई लेई लेई ऐ", "तुंदे टब्बरै गी", "दपैह्रीं 2 बजे". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful everyday Dogri with तुस / तुंदा and जी, as a caring young woman of the family would speak',
  whisperHint: 'आशना, मेरी अगली दुआई कदूं ऐ? प्रिया गी फोन लाई देओ।',
  visitHint: 'नमस्ते, दस्सो केह् तकलीफ ऐ? BP थोढ़ा high ऐ। Telma 40 सवेरे नाश्ते दे बाद इक गोली लैओ।',
  emergency: [
    // "save me"
    /बचाओ|बचाइयो|बचाई (लैओ|लओ|लेओ|लो)|\bbacha(o|iyo)\b|\bbachai (lao|laio|lo)\b/i,
    // "I fell" / "I have fallen" (डिग्गी पेई, ढेई गेआ…)
    /(?<![ऀ-ॿ])(डिग्गी|डिग्गे|ढेई|ढई|गिर) ?(पेई|पेआ|पेया|पेइ|पई|गेई|गेआ|गेया|गई|गया|गयी|पड़ी|पड़ा)|\b(diggi|digi|dhei|dhai) ?(pei|pea|peya|pai|gei|gea|gaya|gayi|gai)\b/i,
    // "chest pain" (छाती च पीड़)
    /(छाती|सीने|सीनै|सीना) ?(च|च्च|चे|में|विच|बिच)? ?(बड़ी |बड़ा |बहुत |तेज |तेज़ )?(पी(ड|ड़)|दर्द)|\b(chhati|chhaati|chati|seene|sine) (ch |che |vich |mein |me )?(badi |bada |bahut |tez |tej )?(peed|peerh|dard)\b/i,
    // "can't breathe" (साह् नेईं आवा करदा, साह् लैना औखा)
    /(?<![ऀ-ॿ])(साह्|साह|सांस|साँस) ?(नेईं|नेई|नेइं|नेईँ|नहीं|नईं) ?(आ|औ|लै|ले)|(?<![ऀ-ॿ])(साह्|साह|सांस|साँस) (लैने|लेने|लैना|लेना) (च |में )?(बड़ी |बड़ा |बहुत )?(औख|तकलीफ|दिक्कत)|\b(saah|sah|saans|sans) (nei|nai|nahi|nahin|nein) (aa|au|lai|le)/i,
    /एंबुलेंस|एम्बुलेंस|ऐम्बुलेंस|ऐंबुलेंस|एंबूलेंस|ambulance/i,
  ],
  doctorOff: [/(डॉक्टर|डाक्टर|डॉक्टर्)\s*-?\s*(मोड|मोड़|मोड्)\s*(बंद|बन्द|ऑफ़|ऑफ|आफ|रोको|रोकी|मुकाओ|मुकाई)/],
}
