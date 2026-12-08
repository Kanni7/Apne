/* Odia (Premium only). Respectful: ଆପଣ and the -ନ୍ତୁ forms, never ତୁ or ତୁମେ. Verbs do not change with the speaker's
   gender, so Beta and Karan need no lines of their own. Sarvam's code for it is od-IN. */
import type { Language } from '../languages.js'

export const or: Language = {
  english: 'Odia',
  native: 'ଓଡ଼ିଆ',
  hello: 'ନମସ୍କାର',
  locale: 'or-IN',
  sarvamCode: 'od-IN',
  script: { name: 'Odia', range: '଀-୿' },
  premiumOnly: true,
  fallback: 'hi',
  stop: '।',
  sarvamMode: 'codemix',
  clock: { morning: 'ସକାଳ', afternoon: 'ଦିପହର', evening: 'ସନ୍ଧ୍ୟା', night: 'ରାତି', say: '{part} {time}ରେ' },
  calendar: {
    days: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
    months: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମଇ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
    long: '{weekday}, {month} {day}',
    short: '{month} {day}',
  },
  manners: (man: boolean) =>
    `Reply in simple, warm, everyday spoken Odia in Odia script, the way a caring ${man ? 'grandson' : 'granddaughter'} talks; ` +
    'not formal, bookish or Sanskritised. Always use the respectful ଆପଣ / ଆପଣଙ୍କ and the respectful verb forms ' +
    '(requests in -ନ୍ତୁ: କୁହନ୍ତୁ, ଖାଆନ୍ତୁ, ନିଅନ୍ତୁ; statements like ଆପଣ ଖାଇଛନ୍ତି, ଆପଣ କହିଲେ); never ତୁ, ତୁମେ, ତୁମର ' +
    'or their verb forms (କର, କୁହ, ଖା). Write medicine names exactly as in the list below, in English letters (Telma 40, not ଟେଲମା).',
  notesStyle: 'respectful, simple spoken Odia with ଆପଣ and the -ନ୍ତୁ forms, as a caring young woman of the family would speak',
  whisperHint: 'ଆଶ୍ନା, ମୋର ପରବର୍ତ୍ତୀ ଔଷଧ କେତେବେଳେ? ପ୍ରିୟାକୁ ଟିକେ ଫୋନ୍ କରନ୍ତୁ।',
  visitHint: 'ନମସ୍କାର, କୁହନ୍ତୁ କ’ଣ ଅସୁବିଧା? BP ଟିକେ high ଅଛି। Telma 40 ସକାଳେ ଜଳଖିଆ ପରେ ଗୋଟିଏ ଟାବଲେଟ୍ ଖାଆନ୍ତୁ।',
  // Sarvam's newest voices do not speak Odia yet; its older ones do.
  voice: { older: true },
  // ଡ଼ comes either as one letter (ଡ଼) or as ଡ + ଼ (ଡ଼), and sometimes without its dot: all three are allowed.
  emergency: [
    // "save me": ବଞ୍ଚାଅ, ବଞ୍ଚାନ୍ତୁ, ବଞ୍ଚାଇ ଦିଅନ୍ତୁ, and Hindi's "bachao" in Odia letters
    /ବଞ୍ଚାଅ|ବଞ୍ଚାନ୍ତୁ|ବଞ୍ଚାଇ\s?ଦିଅ|ବଚାଅ|ବଚାଓ/,
    // "I fell": ମୁଁ ପଡ଼ିଗଲି, ମୁଁ ତଳେ ପଡ଼ିଗଲି, ଖସିପଡ଼ିଲି, ଝୁଣ୍ଟି ପଡ଼ିଲି (ମୁଁ or ତଳେ is required, so "ଶୋଇପଡ଼ିଲି", "I fell asleep", is not one)
    /(ମୁଁ|ମୁ)\s?(ତଳେ\s?)?ପ(ଡ଼|ଡ଼?)ି\s?(ଗ)?ଲି|(ଖସି|ଝୁଣ୍ଟି)\s?ପ(ଡ଼|ଡ଼?)ି\s?(ଗ)?ଲି|ତଳେ\s?ପ(ଡ଼|ଡ଼?)ି\s?ଗଲି/,
    // "chest pain": ଛାତି ଯନ୍ତ୍ରଣା, ଛାତିରେ ଯନ୍ତ୍ରଣା, ଛାତି ବିନ୍ଧୁଛି, ଛାତିରେ ଦରଜ
    /ଛାତି(ରେ)?\s?(ବହୁତ\s|ଭୀଷଣ\s|ଖୁବ୍\s)?((ଯ|ଜ)ନ୍ତ୍ରଣା|ବିନ୍ଧୁ|ଦରଜ|ଦରଦ|ପେନ)/,
    // "I can't breathe": ନିଶ୍ୱାସ ନେଇ ପାରୁନି, ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ, ନିଶ୍ୱାସ ମିଳୁନି
    /(ନି)?ଶ୍(ୱ|ବ)ାସ\s?(ନେଇ\s?(ପାରୁ(ନି|ନାହିଁ|ନାହି)|ହେଉ(ନି|ନାହିଁ))|ନେବାରେ\s?(ବହୁତ\s)?କଷ୍ଟ|ମିଳୁ(ନି|ନାହିଁ)|ବନ୍ଦ\s?ହେଉଛି|ରୁନ୍ଧି)/,
    // "ambulance"
    /(ଆ|ଏ|ଅ)ମ୍ବୁଲ(ା|େ|ୈ)ନ୍ସ/,
  ],
  // ଡାକ୍ତର ମୋଡ୍ ଅଫ୍ / ବନ୍ଦ / ବନ୍ଦ କରନ୍ତୁ
  doctorOff: [/(ଡାକ୍ତର|ଡକ୍ଟର|ଡାକ୍ଟର)୍?\s*-?\s*ମୋ(ଡ଼?|ଡ଼)୍?\s*(ଅଫ|ବନ୍ଦ|ଷ୍ଟପ|ରୋକ)/],
}
