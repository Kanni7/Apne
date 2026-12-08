/* Gujarati. Respectful (તમે with the plural and soft -જો forms, never તું). The companion's own verbs follow his or her
   gender in the progressive and the past (સાંભળી રહી છું / રહ્યો છું), though not in the future (કહી દઈશ). */
import type { Language } from '../languages.js'

export const gu: Language = {
  english: 'Gujarati',
  native: 'ગુજરાતી',
  hello: 'નમસ્તે',
  locale: 'gu-IN',
  script: { name: 'Gujarati', range: '઀-૿' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'સવારે', afternoon: 'બપોરે', evening: 'સાંજે', night: 'રાત્રે', say: '{part} {time} વાગ્યે' },
  calendar: {
    days: ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર'],
    months: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઑગસ્ટ', 'સપ્ટેમ્બર', 'ઑક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'],
    long: '{weekday}, {day} {month}',
    short: '{day} {month}',
  },
  // Gujarati verbs agree with the speaker in the progressive and the past, so the companion's own gender is spelled out.
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Gujarati in Gujarati script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or Sanskritised, and not Hindi words written in Gujarati letters. Always be respectful: use "તમે" / "તમારું" ' +
    'with plural verbs (કહો, લો, બેસો) and soft requests (લેજો, કરજો); never "તું" / "તારું" or the singular forms (કહે, લે, બેસ). ' +
    (man
      ? 'You are a man: use masculine first-person forms (હું સાંભળી રહ્યો છું, હું થોડો વ્યસ્ત છું, હું લખી ન શક્યો). '
      : 'You are a woman: use feminine first-person forms (હું સાંભળી રહી છું, હું થોડી વ્યસ્ત છું, હું લખી ન શકી). ') +
    'Write grammatically correct, natural Gujarati, e.g. "તમે દવા લઈ લીધી છે", "તમારા પરિવારને", "બપોરે 2 વાગ્યે". ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not ટેલ્મા).',
  notesStyle: 'respectful Gujarati with તમે and the soft -જો forms, as a caring young woman of the family would speak',
  whisperHint: 'આશના, મારી હવે પછીની દવા ક્યારે છે? પ્રિયાને ફોન લગાડો.',
  visitHint: 'નમસ્તે, બોલો, શું તકલીફ છે? BP થોડું high છે. Telma 40 સવારે નાસ્તા પછી એક ગોળી લેજો.',
  emergency: [
    /બચાવો|બચાવજો|મને બચાવ|કોઈ બચાવ/,
    // "I fell" only with હું, નીચે or a place: "પડી ગઈ" alone also means "fell ill", "became lonely", "came to know".
    /હું (તો )?(નીચે |લપસીને |ગબડીને )?પડી ગ|હું (તો )?(લપસી|ગબડી) પડ|નીચે પડી ગ(ઈ|યો|યા) છું|(બાથરૂમ(માં)?|સંડાસમાં|દાદર પરથી|પલંગ પરથી) (લપસીને )?પડી ગ/,
    /(છાતી|chest) ?(માં|મા)? ?(બહુ |ખૂબ |જોરથી |સખત )?(દુખ|દુઃખ|દુ:ખ|દર્દ|પેઇન|pain)/i,
    /(શ્વાસ|સ્વાસ) (નથી (લેવા|લઈ|આવ)|(લેવાતો|લેવાતું|લઈ શકાતો|લઈ શકતી|લઈ શકતો|આવતો) નથી|લેવા ?માં (બહુ )?(તકલીફ|મુશ્કેલી)|રૂંધા)/,
    /(એ|ઍ)(મ્|ં)?બ(્યુ|્યૂ|ુ|ૂ)લે?ન્સ|ambulance/i,
  ],
  // All-English "doctor mode off" is English's to hear (it is always listened for); here, mixes like "ડૉક્ટર mode off".
  doctorOff: [
    /(ડૉક્ટર|ડોક્ટર|ડૉકટર|ડોકટર|ડાક્ટર|દાક્તર)\s*-?\s*(મોડ|મૉડ|mode|mod)\s*(બંધ|બન્ધ|ઑફ|ઓફ|સ્ટોપ|સ્ટૉપ|off|band|stop)(?![a-z])/i,
  ],
}
