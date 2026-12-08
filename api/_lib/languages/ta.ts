/* Tamil. Respectful (நீங்கள், -ங்கள்); first-person verbs do not change with the speaker's gender. */
import type { Language } from '../languages.js'

export const ta: Language = {
  english: 'Tamil',
  native: 'தமிழ்',
  hello: 'வணக்கம்',
  locale: 'ta-IN',
  script: { name: 'Tamil', range: '஀-௿' },
  stop: '.',
  // Tamil writes everything in Tamil script, names included, which reads better for a Tamil speaker.
  sarvamMode: 'transcribe',
  clock: { morning: 'காலை', afternoon: 'மதியம்', evening: 'மாலை', night: 'இரவு', say: '{part} {time} மணிக்கு' },
  calendar: {
    days: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
    months: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
    long: '{month} {day}, {weekday}',
    short: '{day} {month}',
  },
  manners: () =>
    'Reply in simple, warm, spoken Tamil in Tamil script. Always be respectful: use நீங்கள் / உங்கள் and respectful verb forms ' +
    '(-ங்கள்). Write medicine names exactly as in the list below, in English letters (Telma 40, not in Tamil letters).',
  notesStyle: 'respectful Tamil with the -ungal forms',
  whisperHint: 'ஆஷ்னா, என் அடுத்த மாத்திரை எப்போது? பிரியாவுக்கு போன் போடுங்கள்.',
  visitHint: 'வணக்கம், என்ன பிரச்சனை? BP கொஞ்சம் அதிகமா இருக்கு. Telma 40 காலையில சாப்பாட்டுக்கு அப்புறம் ஒரு மாத்திரை.',
  spellExamples: 'Shelcal → ஷெல்கால், Metformin → மெட்ஃபார்மின், Atorvastatin → அட்டோர்வாஸ்டாட்டின், BP → பிபி, sugar → சுகர்',
  emergency: [
    /காப்பாத்து|காப்பாற்று/,
    /விழுந்துட்டேன்|விழுந்துவிட்டேன்|கீழே விழுந்தேன்/,
    /நெஞ்சு ?வலி/,
    /மூச்சு (விட|வாங்க) முடிய/,
    /ஆம்புலன்ஸ்/,
  ],
  doctorOff: [/(டாக்டர்|டொக்டர்|மருத்துவர்)\s*-?\s*(மோட்|மோடு|மோட)\s*(ஆஃப்|ஆப்|ஆஃப|நிறுத்து|முடி)/],
}
