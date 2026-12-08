/* Marathi. Respectful (तुम्ही, the -आ forms: सांगा, घ्या, करा), and the companion's own present-tense verbs follow his
   or her gender (मी ऐकतेय / ऐकतोय). The future (मी सांगेन) is the same for both. */
import type { Language } from '../languages.js'

export const mr: Language = {
  english: 'Marathi',
  native: 'मराठी',
  hello: 'नमस्कार',
  locale: 'mr-IN',
  script: { name: 'Devanagari (as used for Marathi)', range: 'ऀ-ॿ' },
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री', say: '{part} {time} वाजता' },
  calendar: {
    days: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    months: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Marathi present-tense and "I am" phrases agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Marathi in Devanagari script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or Sanskritised, and not Hindi. Always use "तुम्ही" with the respectful plural forms ' +
    '(तुमचं, तुम्हाला, सांगा, घ्या, करा, तुम्ही घेतलंत); never "तू", "तुला", "तुझं" or the singular forms (सांग, घे, कर). ' +
    (man
      ? 'You are a man: use masculine first-person forms (मी ऐकतोय, मी सांगतो, मी थोडा कामात आहे, मी आलो). '
      : 'You are a woman: use feminine first-person forms (मी ऐकतेय, मी सांगते, मी थोडी कामात आहे, मी आले). ') +
    'Write grammatically correct, natural Marathi, e.g. "तुम्ही औषध घेतलं आहे", "तुमच्या घरच्यांना", "दुपारी 2 वाजता". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful everyday Marathi with तुम्ही and the polite -आ forms (घ्या, करा), as a caring young woman of the family would speak',
  whisperHint: 'आशना, माझं पुढचं औषध कधी आहे? प्रियाला फोन लावा.',
  visitHint: 'नमस्कार, बोला, काय त्रास होतोय? BP थोडा high आहे. Telma 40 सकाळी नाश्त्यानंतर एक गोळी घ्या.',
  spellExamples: 'Shelcal → शेलकॅल, Metformin → मेटफॉर्मिन, Atorvastatin → अटोर्व्हास्टॅटिन, BP → बीपी, sugar → शुगर',
  emergency: [
    // "save me": मला वाचवा / वाचव (not वाचवायचे, "to save money"), वाचवा वाचवा, कोणीतरी वाचवा
    /(मला|कोणीतरी|कुणीतरी)\s*वाचवा?(?![ऀ-ॿ])|वाचवा\s*,?\s*वाचवा/,
    // "I fell": मी पडले / पडलो, मी खाली पडले, घसरून पडलो (not मी जरा पडले "I lay down", not मी पडले तर "if I fall")
    /मी\s*(खाली\s*|घसरून\s*|धडपडून\s*)?पड(ले|लो|लेय|लोय|ल्ये|ल्यो)(?![ऀ-ॿ])(?!\s*तर(?![ऀ-ॿ]))|घसरून\s*पड(ले|लो)/,
    // "chest pain": छातीत दुखतंय / खूप दुखतंय / कळ येतेय / वेदना (not छातीत दुखत नाही)
    /छातीत?\s*(खूप\s*|फार\s*|जोरात\s*|एकदम\s*)?(दुख(?![तंेयूलाीत]*\s*नाही)|कळा?(?![ऀ-ॿ])|वेदना)/,
    // "can't breathe": श्वास घेता येत नाही / घ्यायला त्रास होतोय / श्वास कोंडतोय, दम कोंडतोय
    /(श्वास|स्वास)\s*(च\s*)?(घेता\s*येत\s*नाही|घेता\s*येईना|घ्यायला\s*(खूप\s*|फार\s*)?(त्रास|अडचण)|कोंड|अडक)|दम\s*कोंड/,
    // "ambulance", however it is spelled (ॲम्ब्युलन्स, अँब्युलन्स, एम्बुलेंस…)
    /ब(्यु|्यू|ु|ू)ल(े|ॅ)?(न्|ं)स|रुग्णवाहिका|ambulance/i,
    // in English letters (some recognisers write Marathi this way)
    /\b(mala|konitari|kunitari) (vachva|wachva|vachawa|wachawa|vachav|wachav)\b/i,
    /\bmi (khali )?(padle|padlo|padale|padalo)\b(?! tar\b)/i,
  ],
  doctorOff: [/(डॉक्टर|डाक्टर|डॉक्टर्)\s*-?\s*(मोड|मोड्|मोडे)\s*(बंद|ऑफ|ऑफ़|आफ|थांबव)/],
}
