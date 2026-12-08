/* Bodo (Boro), in Devanagari, its official script. Premium only: Sarvam hears it, and its Hindi voice reads it (same
   letters). Respectful (the honorific नोंथां, gentle requests with -दो and अन्नानै); verbs do not change with the
   speaker's gender. Hindi's safety phrases are heard too (बचाओ, गिर गई), so this list holds the Bodo ones. */
import type { Language } from '../languages.js'

export const brx: Language = {
  english: 'Bodo',
  native: 'बर’',
  hello: 'खुलुमबाय',
  locale: 'brx-IN',
  script: { name: 'Devanagari (as used for Bodo)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'फुं', afternoon: 'बेलासि', evening: 'मोनाबिलि', night: 'हर', say: '{part} {time} बाजियाव' },
  calendar: {
    days: ['रबिबार', 'समबार', 'मंगलबार', 'बुधबार', 'बिस्थिबार', 'सुखुरबार', 'सनिबार'],
    months: ['जानुवारी', 'फेब्रूवारी', 'मार्च', 'एप्रिल', 'मे', 'जुन', 'जुलाई', 'आगष्ट', 'सेप्थेम्बर', 'अक्ट’बर', 'नवेम्बर', 'डिसेम्बर'],
    long: '{weekday}, {month} {day}',
    short: '{month} {day}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Bodo (Boro) in Devanagari script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not Hindi and not Assamese: use Bodo words and grammar (आं, नोंथां, बे, मा, माब्ला; -खौ, -नो, -आव, -निफ्राय, -जों, -नि थाखाय; ' +
    'verbs in -दों, -बाय, -गोन, -आ, -याखै; मुलि for medicine, नखर for family, मोजां for good). Keep sentences short and plain. ' +
    'Always be respectful to her: use the honorific "नोंथां" (नोंथांनि, नोंथांखौ, नोंथांनो) and gentle requests (अन्नानै, and -दो: बुंदो, जादो, थादो); ' +
    'never the plain "नों" (नोंनि, नोंखौ, नोंनो) and never bare commands (बुं, जा, था). Bodo verbs do not change with your gender (आं खोनासंदों, आं बुंगोन). ' +
    'Write natural Bodo, e.g. "नोंथां मुलि जाबाय ना?", "नोंथांनि नखरनो", "बेलासि 2:00 बाजियाव". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful, simple spoken Bodo with नोंथां and gentle -दो requests, as a caring young woman of the family would speak',
  whisperHint: 'आशना, आंनि उननि मुलि माब्ला? प्रियानो फोन खालामदो।',
  visitHint: 'खुलुमबाय, बुंदो मा जाबाय? BP इसे high दं। Telma 40 फुंनि ओंखाम जानायनि उनाव मोनसे जादो।',
  voice: { as: 'hi-IN' },
  emergency: [
    // "save me": आंखौ रैखा खालामदो ("protect me"), आंखौ बाचा(व) (Hindi's बचाओ is heard too)
    /आंख(?:ौ|ो) ?(?:रैखा|बाचा)|रैखा खालाम ?(?:दो|हो|हरदो)/,
    // "I fell": (आं) गोग्लैबाय / गोग्लैखो (Hindi's गिर गई is heard too)
    /(?<![ऀ-ॿ])गोग्लै(?:बाय|खो|नानै|याखो)|\bgoglai ?(?:bai|kho)\b/i,
    // "chest pain": गोरबो / बिखा सायो ("my chest / heart hurts")
    /(?<![ऀ-ॿ])(?:गोरबो|बिखा|बुकु)(?:आव|याव|नि)? ?(?:जोबोद |गोख्रोंयै |इसे )?(?:सायो|सादों|साबाय|सानाय|साखो)/,
    // "can't breathe": हां लानो हाया ("I can't take a breath"), हां लानो गोब्राब ("breathing is hard"); हां is "breath"
    // only before these words (in Hindi it is "yes")
    /(?<![ऀ-ॿ])हां (?:लानो|बोनो) ?(?:हाया|हायाखै|गोब्राब)/,
    /(?:ए|ऐ|अ)(?:म्|ं)बुल(?:े|ें|ा)(?:न्|ं)स|ambulance/i,
  ],
  // डाक्टर मोड अफ / बन्द / थाद’ ("stop")
  doctorOff: [/(?:डॉक्टर|डाक्टर|डक्टर|डाक्टार)\s*-?\s*(?:मोड|मोड़|मड|म’ड|म'ड)\s*(?:बन्द|बंद|ऑफ़|ऑफ|अफ|आफ|थाद|थाथ)/],
}
