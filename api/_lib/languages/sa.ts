/* Sanskrit, in the easy spoken style of Samskrita Bharati. Premium only: Sarvam hears it, and its Hindi voice reads it
   (same Devanagari letters). Respectful (भवती / भवान् with third-person verbs: वदतु, स्वीकरोतु); the companion's own
   participles follow his or her gender (श्रुतवती / श्रुतवान्). */
import type { Language } from '../languages.js'

export const sa: Language = {
  english: 'Sanskrit',
  native: 'संस्कृतम्',
  hello: 'नमस्कारः',
  locale: 'sa-IN',
  script: { name: 'Devanagari (as used for Sanskrit)', range: 'ऀ-ॿ' },
  premiumOnly: true,
  fallback: 'hi',
  voice: { as: 'hi-IN' },
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'प्रातः', afternoon: 'मध्याह्ने', evening: 'सायं', night: 'रात्रौ', say: '{part} {time} वादने' },
  calendar: {
    days: ['रविवासरः', 'सोमवासरः', 'मंगलवासरः', 'बुधवासरः', 'गुरुवासरः', 'शुक्रवासरः', 'शनिवासरः'],
    months: ['जनवरीमासः', 'फरवरीमासः', 'मार्चमासः', 'अप्रैलमासः', 'मईमासः', 'जूनमासः', 'जुलाईमासः', 'अगस्तमासः', 'सितंबरमासः', 'अक्तूबरमासः', 'नवंबरमासः', 'दिसंबरमासः'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Sanskrit past participles (क्तवतु) and adjectives agree with the speaker, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Sanskrit in Devanagari script, in the easy conversational style of Samskrita Bharati, the way a caring ${man ? 'grandson' : 'granddaughter'} talks: ` +
    'short sentences, common words, correct grammar; not literary or ornate, no long compounds. ' +
    'Always be respectful: address her as भवती (भवान् if the elder is a man) with third-person verb forms (भवती वदतु, कृपया स्वीकरोतु, भवत्याः औषधम्); ' +
    'never त्वम्, तव, ते or second-person verbs (वद, कुरु). ' +
    (man
      ? 'You are a man: use masculine forms for yourself (अहं श्रुतवान्, अहं लिखितवान्, अहं व्यस्तः अस्मि). '
      : 'You are a woman: use feminine forms for yourself (अहं श्रुतवती, अहं लिखितवती, अहं व्यस्ता अस्मि). ') +
    'Say times simply, e.g. "मध्याह्ने 2 वादने". Write medicine names exactly as in the list below, in English letters (Telma 40, not टेल्मा).',
  notesStyle: 'simple spoken Sanskrit in the Samskrita Bharati style, addressing her as भवती with third-person verbs (स्वीकरोतु, करोतु), in short clear sentences',
  whisperHint: 'आशना, मम अग्रिमम् औषधं कदा? कृपया प्रियायै दूरवाणीं करोतु।',
  visitHint: 'नमस्ते, का समस्या अस्ति? BP किञ्चित् high अस्ति। Telma 40 प्रातः प्रातराशानन्तरम् एकां गुलिकां स्वीकरोतु।',
  emergency: [
    // "save me" (मां रक्षतु, रक्ष रक्ष); not रक्षा, which is also a blessing or a prayer
    /(?<![ऀ-ॿ])(मां|माम्) ?रक्ष(?!ा)|रक्षतु रक्षतु|रक्ष रक्ष|रक्षत रक्षत/,
    // "I fell" / "I have fallen" (अहं पतिता, पतितवती अस्मि)
    /(?<![ऀ-ॿ])(अहं|अहम्) ?(अधः |भूमौ )?(पतितः|पतिता|पतितवती|पतितवान्)|(पतितः|पतिता|पतितवती|पतितवान्) ?अस्मि|पतितोऽस्मि/,
    // "chest pain" (वक्षसि वेदना)
    /(वक्षसि|वक्षःस्थले|वक्षस्थले|उरसि) ?(तीव्रा |तीव्र |अतीव |बहु |महती )?(वेदना|पी(ड़?|ड़)ा)/,
    // "can't breathe" (श्वसितुं न शक्नोमि, श्वासः न आगच्छति)
    /(श्वसितुं|श्वसितुम्|श्वासं ग्रहीतुं|श्वासं ग्रहीतुम्|श्वासं स्वीकर्तुं|श्वासं स्वीकर्तुम्) (न|नैव) शक्|श्वसितुं? (अतीव )?(कष्टम्|कठिनम्)|श्वासः (न|नैव) (आगच्छति|आयाति|चलति)/,
    // "ambulance" (रुग्णवाहिका)
    /रुग्णवाहिक|एम्बुल|एंबुल|ऐम्बुल|ऐंबुल|ambulance/i,
  ],
  doctorOff: [
    /(डॉक्टर|डाक्टर|डॉक्टर्|वैद्य)\s*-?\s*(मोड|मोड़)[ंःम्]*\s*(विरमतु|विरम|स्थगयतु|स्थगय|स्थगितम्|समापयतु|समाप्तम्|बंद|बन्द|ऑफ़|ऑफ|आफ)/,
  ],
}
