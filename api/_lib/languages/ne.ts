/* Nepali, as spoken in Sikkim and Darjeeling (standard Nepali). Respectful (तपाईं, -नुहुन्छ, -नुहोस्), and the
   companion's own progressive verbs follow his or her gender (सुनिरहेकी / सुनिरहेको छु). Premium only: Sarvam has
   no Nepali voice, so its Hindi voice reads it. */
import type { Language } from '../languages.js'

// ड, ड़ (either way it is typed) or ड़: speech-to-text writes Nepali ड both ways.
const D = '(?:ड़|ड़?)'

export const ne: Language = {
  english: 'Nepali',
  native: 'नेपाली',
  hello: 'नमस्ते',
  locale: 'ne-IN',
  script: { name: 'Devanagari (as used for Nepali)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'बिहान', afternoon: 'दिउँसो', evening: 'साँझ', night: 'राति', say: '{part} {time} बजे' },
  calendar: {
    days: ['आइतबार', 'सोमबार', 'मङ्गलबार', 'बुधबार', 'बिहिबार', 'शुक्रबार', 'शनिबार'],
    months: ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'],
    long: '{month} {day}, {weekday}',
    short: '{month} {day}',
  },
  // Nepali progressive and perfect verbs agree with the speaker (सुनिरहेकी छु / सुनिरहेको छु), and so does "of" before
  // a noun (कमलाकी सहयोगी / कमलाको सहयोगी), so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Nepali in Devanagari script, as Nepali speakers in Sikkim and Darjeeling talk, the way a caring ${man ? 'grandson' : 'granddaughter'} talks to an elder; ` +
    'not formal, bookish or Sanskritised, and not Hindi: use Nepali words and verbs (छ, छु, हो, छैन, पनि, अहिले, औषधि), not Hindi ones (है, हूँ, नहीं, भी, अभी, दवा). ' +
    'Always use the respectful "तपाईं" (or "हजुर") with its honorific verb forms (-नुहुन्छ, -नुभयो, -नुहोस्: भन्नुहोस्, लिनुहोस्, खानुहोस्); ' +
    'never "तँ" or "तिमी", and never their verb forms (भन्, भन, खाऊ, गर). ' +
    (man
      ? 'You are a man: use masculine first-person forms (म सुनिरहेको छु, मैले गरेको छु, कमला आमाको सहयोगी). '
      : 'You are a woman: use feminine first-person forms (म सुनिरहेकी छु, मैले गरेकी छु, कमला आमाकी सहयोगी). ') +
    'Write grammatically correct, natural Nepali, e.g. "तपाईंले औषधि खाइसक्नुभयो", "तपाईंको परिवारलाई", "दिउँसो 2 बजे". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'respectful everyday Nepali with तपाईं and the -नुहुन्छ / -नुहोस् forms, as a caring young woman of the family would speak; not Hindi',
  whisperHint: 'आशना, मेरो अर्को औषधि कति बेला खाने हो? प्रियालाई फोन लगाइदिनुहोस्।',
  visitHint: 'नमस्ते, भन्नुहोस् के समस्या छ? BP अलि high छ। Telma 40 बिहान खाजा खाएपछि एउटा चक्की खानुहोस्।',
  voice: { as: 'hi-IN' },
  emergency: [
    // "save me": मलाई बचाउनुहोस्, बचाऊ… (not बचाउने / बचाउँछ, "to save money"; not बचाओस्, "may God save")
    /(मलाई|हामीलाई) ?बचा|बचाऊ(?!ँ)|बचाउ(?=$|[\s।!?,.])|बचाओ(?!स)|\b(malai )?bacha(u|o|unuhos|idinuhos)\b/i,
    // "I fell / I have fallen"
    new RegExp(
      `ल${D}िहाले|ल${D}ेछु|ल${D}िसके|ल${D}ेको छु|` +
        `म (त |पनि )?(भुइँमा |भुईंमा |भुँइमा |भुइमा |तल |बाटोमा |बाथरुममा )?(ल${D}े(ँ|ं)?|ढले(ँ|ं)?|खसे(ँ|ं)?)(?=$|[\\s।!?,.])|` +
        `\\b(ma )?ladi(hale|haale)n?\\b`,
      'i',
    ),
    // "chest pain"
    /छाती(मा)? ?(धेरै |एकदमै |एकदम |साह्रै |निकै |अति |असाध्यै |जोडले )?(दुख|पीडा|पिडा|दर्द|च्याप|चस्क)|\bchh?ati (dukh|ma dukh)/i,
    // "can't breathe"
    /(सास|स्वास|श्वास) (नै )?(फेर्न|लिन) (सकिन|सक्दिन|सकिरहेको छैन|सकेको छैन|गाह्रो|मुस्किल|असजिलो)|(सास|स्वास|श्वास) (आएन|आउँदैन|आइरहेको छैन|रोकियो|अड्कियो)/,
    // "ambulance"
    /(ए|ऐ)(म्|ं)बुल(े|ा)(न्|ं)स|ambulance/i,
  ],
  doctorOff: [new RegExp(`(डाक्टर|डॉक्टर|डक्टर|डाक्टर्)\\s*-?\\s*मो${D}्?\\s*(बन्द|बंद|अफ|ऑफ|आफ|रोक)`)],
}
