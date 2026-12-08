/* Telugu. Respectful (మీరు, the -అండి forms); first-person verbs do not change with the speaker's gender. */
import type { Language } from '../languages.js'

export const te: Language = {
  english: 'Telugu',
  native: 'తెలుగు',
  hello: 'నమస్కారం',
  locale: 'te-IN',
  script: { name: 'Telugu', range: 'ఀ-౿' },
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి', say: '{part} {time} గంటలకు' },
  calendar: {
    days: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'],
    months: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జులై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
    long: '{day} {month}, {weekday}',
    short: '{day} {month}',
  },
  // Telugu verbs do not change with the speaker's gender; only nouns she might call herself by do.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Telugu in Telugu script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish (grandhika) or Sanskritised. Always be respectful: use మీరు / మీ and the respectful -అండి verb forms ' +
    '(చెప్పండి, వేసుకోండి, రండి, ఉన్నారా?); never నువ్వు / నీ or the plain forms (చెప్పు, తీసుకో, రా). ' +
    'Speak of her family and others with the respectful plural verb (ప్రియ ఫోన్ చేశారు), which does not depend on their gender. ' +
    'Your own verbs do not change with your gender (నేను వింటున్నాను, చెప్తాను); ' +
    (man
      ? 'you are a man, so if you call yourself by a noun use the masculine one (మనవడిని, సహాయకుడిని). '
      : 'you are a woman, so if you call yourself by a noun use the feminine one (మనవరాలిని, సహాయకురాలిని). ') +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not టెల్మా).',
  notesStyle: 'respectful, everyday spoken Telugu with మీరు and the -అండి forms (చెప్పండి, వేసుకోండి), as a caring grandchild would speak',
  whisperHint: 'ఆష్నా, నా తర్వాతి మందు ఎప్పుడు? ప్రియకి ఫోన్ చేయండి.',
  visitHint: 'నమస్కారం, చెప్పండి ఏం ఇబ్బంది? BP కొంచెం high గా ఉంది. Telma 40 ఉదయం టిఫిన్ తర్వాత ఒక మాత్ర వేసుకోండి.',
  spellExamples: 'Shelcal → షెల్‌కాల్, Metformin → మెట్‌ఫార్మిన్, Atorvastatin → అటోర్వాస్టాటిన్, BP → బీపీ, sugar → షుగర్',
  emergency: [
    // "save me" (not కాపాడుకోండి, "take care of [your health]")
    /కాపాడండి|కాపాడు(?!\s*కో)(?![ఀ-౿])|రక్షించండి|రక్షించు(?![ఀ-౿])|\bk(a|aa)p(a|aa)d(andi|u)\b/i,
    // "I fell": only after నేను / కింద / జారి, so కంగారు పడ్డాను ("I got flustered") and ఫోన్ కింద పడింది ("the phone fell") stay calm
    /(^|నేను\s*|కింద\s*|కిందకి\s*|కిందకు\s*|కిందికి\s*|జారి\s*)పడ(్డా|ిపోయా)(ను)?(?![ఀ-౿])|\b(nenu|kinda|kindha|jaari|jari)\s*(padd(a|aa)nu|padipoy(a|aa)nu)\b/i,
    /(ఛాతీ|ఛాతి|చాతీ|చాతి|గుండె)(లో|ల్లో)?\s*(చాలా |బాగా |విపరీతంగా |గట్టిగా )?నొప్పి|\b(chaathi|chathi|chaati|chati|gunde)\s*(lo|llo)?\s*noppi\b/i,
    /(ఊపిరి|ఉపిరి|శ్వాస)\s*(ఆడ|అంద)(ట్లేదు|(టం|డం)\s*(లేదు|కష్టంగా))|(ఊపిరి|శ్వాస)\s*తీసుకోలేకపోతున్నా|\b(oopiri|upiri)\s*aad(atledu|atam ledu|adam ledu)\b/i,
    /అంబులెన్స్|ఆంబులెన్స్|అంబులెన్సు|అంబ్యులెన్స్|ambulance/i,
  ],
  doctorOff: [/(డాక్టర్|డాక్టరు|డాక్టర|వైద్యుడు)[\s‌]*-?\s*(మోడ్|మోడు|మోడ)[\s‌]*(ని|ను)?\s*(ఆఫ|ఆప|బంద్|క్లోజ్|ముగించ)/],
}
