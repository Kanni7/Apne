/* Konkani (standard Goan Konkani, in Devanagari). Respectful (तुमी, तुमकां, the polite -आत forms: करात, घेयात), and the
   companion's own future and past verbs follow his or her gender (हांव सांगतलें / सांगतलों). Sarvam has no Konkani voice,
   so the Marathi voice reads it. */
import type { Language } from '../languages.js'

export const kok: Language = {
  english: 'Konkani',
  native: 'कोंकणी',
  hello: 'नमस्कार',
  locale: 'kok-IN',
  script: { name: 'Devanagari (as used for Konkani)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'mr',
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'सकाळीं', afternoon: 'दनपारां', evening: 'सांजेर', night: 'रातीं', say: '{part} {time} वरां' },
  calendar: {
    days: ['आयतार', 'सोमार', 'मंगळार', 'बुधवार', 'बिरेस्तार', 'शुक्रार', 'शेनवार'],
    months: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रील', 'मे', 'जून', 'जुलय', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Konkani future and past verbs agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Konkani (standard Goan Konkani) in Devanagari script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal or Sanskritised, and not Marathi. Always use "तुमी" with the respectful plural forms ' +
    '(तुमकां, तुमचें, सांगात, घेयात, करात); never "तूं", "तुका", "तुजें" or the singular forms (सांग, घे, कर). ' +
    (man
      ? 'You are a man: use masculine first-person forms (हांव आयलों, हांव सांगतलों, हांव करतलों). '
      : 'You are a woman: use feminine first-person forms (हांव आयलें, हांव सांगतलें, हांव करतलें). ') +
    'Write grammatically correct, natural Konkani, e.g. "तुमी वखद घेतलां", "तुमच्या घरच्यांक", "दनपारां 2 वरां". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful everyday Goan Konkani with तुमी and the polite -आत forms (घेयात, करात), as a caring young woman of the family would speak',
  whisperHint: 'आशना, म्हजें फुडलें वखद केन्ना? प्रियाक फोन करात.',
  visitHint: 'नमस्कार, सांगात, कितें त्रास जाता? BP मात्शो high आसा. Telma 40 सकाळीं न्हेरी उपरांत एक गुळी घेयात.',
  emergency: [
    // "save me": म्हाका वाचयात / वाचय (Marathi वाचवा too), वाचयात वाचयात
    /(म्हाका|मला)\s*(वाचय|वाचोय|वाचव)(ात|ा)?(?![ऀ-ॿ])|वाचयात\s*,?\s*वाचयात/,
    // "I fell": हांव पडलें / पडलों, हांव सकयल पडलें, घसरून पडलों
    /हांव\s*(सकयल\s*|खाला\s*|घसरून\s*|घसरोन\s*)?पड(लें|लों|ले|लो|लां|ल्यां)(?![ऀ-ॿ])|घसर(ू|ो)न\s*पड(लें|लों|ले|लो)/,
    // "chest pain": छातयेंत दुखता / खूब दुखता / कळ / वेदना (not दुखना, "does not hurt")
    /छात(ी|ये|यें|य)[ऀ-ॿ]*\s*(खूब\s*|भोव\s*|बरेंच\s*|जोरान\s*)?(दुख(?!ना|[ुू]ं?क?\s*ना)|कळ(?![ऀ-ॿ])|वेदना)/,
    // "can't breathe": स्वास घेवंक जायना / कश्ट जाता, स्वास कोंडता
    /(स्वास|श्वास)\s*(घेवंक|घेवपाक|घेंवक|घेवूंक)\s*(जायना|जमना|येना|कश्ट|कष्ट|त्रास)|(स्वास|श्वास)\s*कोंड/,
    // "ambulance", however it is spelled
    /ब(्यु|्यू|ु|ू)ल(े|ॅ)?(न्|ं)स|ambulance/i,
  ],
  doctorOff: [/(डॉक्टर|डाक्टर|डॉक्टर्|दोतोर|दोत्तोर)\s*-?\s*(मोड|मोड्)\s*(बंद|ऑफ|ऑफ़|आफ|थांबय)/],
  voice: { as: 'mr-IN' },
}
