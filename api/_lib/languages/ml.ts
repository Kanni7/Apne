/* Malayalam (Premium only). Respectful: polite -ഊ / -ഓളൂ requests, നിങ്ങൾ only where a pronoun is needed, never നീ.
   First-person verbs do not change with the speaker's gender, so Beta and Karan need no lines of their own. */
import type { Language } from '../languages.js'

export const ml: Language = {
  english: 'Malayalam',
  native: 'മലയാളം',
  hello: 'നമസ്കാരം',
  locale: 'ml-IN',
  script: { name: 'Malayalam', range: 'ഀ-ൿ' },
  premiumOnly: true,
  fallback: 'en',
  stop: '.',
  sarvamMode: 'codemix',
  clock: { morning: 'രാവിലെ', afternoon: 'ഉച്ചയ്ക്ക്', evening: 'വൈകുന്നേരം', night: 'രാത്രി', say: '{part} {time} മണിക്ക്' },
  calendar: {
    days: ['ഞായറാഴ്‌ച', 'തിങ്കളാഴ്‌ച', 'ചൊവ്വാഴ്‌ച', 'ബുധനാഴ്‌ച', 'വ്യാഴാഴ്‌ച', 'വെള്ളിയാഴ്‌ച', 'ശനിയാഴ്‌ച'],
    months: ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്‌ടോബർ', 'നവംബർ', 'ഡിസംബർ'],
    long: '{month} {day}, {weekday}',
    short: '{month} {day}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Malayalam in Malayalam script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks to a grandparent; ` +
    'not formal, bookish or Sanskritised. Always be respectful: where a "you" is needed use നിങ്ങൾ / നിങ്ങളുടെ (താങ്കൾ is too formal), ' +
    'though it is often warmer to use the name you are given for them (e.g. കമലമ്മ) or to leave the pronoun out, as Malayalam allows. ' +
    'Ask and suggest politely (കഴിച്ചോളൂ, പറഞ്ഞോളൂ, ഇരിക്കൂ, ഒന്ന് നോക്കാമോ?); never use നീ / നിന്റെ / നിനക്ക് or blunt commands like പറ, കഴിക്ക്, ഇരിക്ക്. ' +
    'Write medicine names exactly as in the list below, in English letters (Telma 40, not ടെൽമ).',
  notesStyle: 'warm, simple spoken Malayalam with respectful forms (കഴിച്ചോളൂ, -ഊ; നിങ്ങൾ, never നീ), as a caring young woman of the family would speak',
  whisperHint: 'ആഷ്ന, എന്റെ അടുത്ത മരുന്ന് എപ്പോഴാണ്? പ്രിയയെ ഒന്ന് വിളിക്കൂ.',
  visitHint: 'നമസ്കാരം, എന്താ ബുദ്ധിമുട്ട്? BP കുറച്ച് high ആണ്. Telma 40 രാവിലെ breakfast കഴിഞ്ഞ് ഒരു ഗുളിക കഴിക്കണം.',
  // Sarvam's newest voices do not speak Malayalam yet; its older ones do.
  voice: { older: true },
  // Chillu letters (ൻ ൽ ർ) may come atomic or as consonant + ്, so both are allowed where they matter.
  emergency: [
    // "save me": രക്ഷിക്കണേ, രക്ഷിക്കൂ, രക്ഷിക്കോ (not രക്ഷിക്കോളാം, "I'll look after it"), എന്നെ രക്ഷിക്ക്
    /രക്ഷിക്ക(ണേ|ണെ|ൂ|ോ(?!ള))|എന്നെ\s?രക്ഷിക്ക്/,
    // "I fell": ഞാൻ വീണു, ഞാൻ താഴെ വീണു, ഞാൻ തെന്നി വീണു, ഞാൻ വീണുപോയി (ഞാൻ is required: "the glass fell" is വീണു too)
    /(ഞാൻ|ഞാന്)\s?(ഒന്ന്\s?|ഇപ്പോൾ\s|താഴെ\s|നിലത്ത്\s|തെന്നി\s?|കാൽ\s?തെറ്റി\s|തലകറങ്ങി\s|ബാത്ത്റൂമിൽ\s|കുളിമുറിയിൽ\s)*വീണ[ുി]/,
    // "chest pain": നെഞ്ചുവേദന, നെഞ്ച് വേദന, നെഞ്ചിൽ വേദന, നെഞ്ച് വേദനിക്കുന്നു
    /നെഞ്ച(ു|്|ിൽ|ില്|ിന്|ിനു|ത്ത്)?\s?(ഭയങ്കര\s|വല്ലാത്ത\s|നല്ല\s|കുത്തുന്ന\s)?വേദന/,
    // "I can't breathe": ശ്വാസം കിട്ടുന്നില്ല, ശ്വാസം മുട്ടുന്നു, ശ്വാസമെടുക്കാൻ പറ്റുന്നില്ല, ശ്വസിക്കാൻ കഴിയുന്നില്ല
    /ശ്വാസം\s?(കിട്ടുന്നില്ല|കിട്ടണില്ല|മുട്ടുന്നു)|(ശ്വാസം\s?എ|ശ്വാസമെ)ടുക്കാ(ൻ|ന്)?\s?(പറ്റുന്നില്ല|പറ്റണില്ല|പറ്റില്ല|കഴിയുന്നില്ല|വയ്യ)|ശ്വസിക്കാ(ൻ|ന്)?\s?(പറ്റുന്നില്ല|പറ്റണില്ല|പറ്റില്ല|കഴിയുന്നില്ല|വയ്യ)/,
    // "ambulance"
    /ആംബുല|അംബുല|ആമ്പുല|ആമ്ബുല/,
  ],
  // ഡോക്ടർ മോഡ് ഓഫ് / ഓഫാക്കൂ / നിർത്തൂ / അവസാനിപ്പിക്കൂ
  doctorOff: [/ഡോക്(ട|റ്റ)(ർ|ര്|റ്|റ)\s*-?\s*മോ(ഡ|ട)്?\s*(ഓഫ|നിർത്ത|നിര്ത്ത|അവസാനിപ്പിക്ക|ക്ലോസ്|സ്റ്റോപ്പ്|അടയ്ക്ക|അടക്ക)/],
}
