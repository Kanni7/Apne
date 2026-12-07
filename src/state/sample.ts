/* Sample family used by the prototype until real pairing (phase 4) replaces it.
   Everything here is invented; phone numbers are not real and are never dialled. */
import { doseKey } from './selectors'
import { dayKey, minutesOf, toMinutes } from './time'
import type { ActivityEvent, Alert, AppState, Consultation, Contact, Medicine } from './types'
import { sampleMetrics } from '../wearable/metrics'

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

const DAY = 86_400_000

const ONE_TABLET = { en: '1 tablet', hi: '1 गोली', ta: '1 மாத்திரை' }
const FOR_BP = { en: 'for blood pressure', hi: 'बीपी के लिए', ta: 'ரத்த அழுத்தத்துக்கு' }

export const SAMPLE_MEDICINES: Medicine[] = [
  {
    id: 'telma',
    name: 'Telma 40',
    dose: ONE_TABLET,
    purpose: FOR_BP,
    schedule: [{ time: '08:00', food: 'after_breakfast' }],
    color: '#c4563a',
    source: 'family',
  },
  {
    id: 'metformin',
    name: 'Metformin 500',
    dose: ONE_TABLET,
    purpose: { en: 'for sugar', hi: 'शुगर के लिए', ta: 'சர்க்கரைக்கு' },
    schedule: [
      { time: '08:30', food: 'after_breakfast' },
      { time: '20:30', food: 'after_dinner' },
    ],
    color: '#2f6797',
    source: 'family',
  },
  {
    id: 'shelcal',
    name: 'Shelcal 500',
    dose: ONE_TABLET,
    purpose: { en: 'for strong bones', hi: 'हड्डियों के लिए', ta: 'எலும்பு வலிமைக்கு' },
    schedule: [{ time: '14:00', food: 'after_lunch' }],
    color: '#7b4a83',
    source: 'family',
  },
  {
    id: 'atorva',
    name: 'Atorvastatin 10',
    dose: ONE_TABLET,
    purpose: { en: 'for cholesterol', hi: 'कोलेस्ट्रॉल के लिए', ta: 'கொலஸ்ட்ராலுக்கு' },
    schedule: [{ time: '21:30', food: 'bedtime' }],
    color: '#2e7a55',
    source: 'family',
  },
]

/** The sample day story leaves this dose untaken, so the family app has something gentle to flag. */
const SAMPLE_FORGOTTEN = 'shelcal'

export const SAMPLE_CONTACTS: Contact[] = [
  { id: 'priya', name: { en: 'Priya', hi: 'प्रिया', ta: 'பிரியா' }, relation: 'daughter', city: 'Bengaluru', phone: '+910000000001', color: '#c4563a', demo: true },
  { id: 'arjun', name: { en: 'Arjun', hi: 'अर्जुन', ta: 'அர்ஜுன்' }, relation: 'son', city: 'Pune', phone: '+910000000002', color: '#2f6797', demo: true },
  { id: 'mehta', name: { en: 'Dr. Mehta', hi: 'डॉ. मेहता', ta: 'டாக்டர் மேத்தா' }, relation: 'doctor', phone: '+910000000003', color: '#2e7a55', demo: true },
  { id: 'sunita', name: { en: 'Sunita ji', hi: 'सुनीता जी', ta: 'சுனிதா' }, relation: 'neighbour', phone: '+910000000004', color: '#7b4a83', demo: true },
]

function sampleConsultation(now: number): Consultation {
  const at = now - 2 * DAY - 3 * 3_600_000
  const followUp = new Date(at + 14 * DAY)
  return {
    id: 'consult-sample',
    at,
    durationS: 566,
    doctor: { name: 'Dr. Anil Mehta', speciality: 'General physician' },
    spokenLanguages: ['Hindi', 'English'],
    transcript: [
      { speaker: 'doctor', t: 0, text: 'नमस्ते कमला जी, आइए बैठिए। बताइए, कैसी तबीयत है?' },
      { speaker: 'patient', t: 6, text: 'नमस्ते doctor साहब। सुबह उठते ही थोड़ा चक्कर आता है, और घुटनों में दर्द रहता है।' },
      { speaker: 'doctor', t: 17, text: 'अच्छा, पहले BP देख लेते हैं… 150 by 92 है, थोड़ा high है। Telma 40 रोज़ ले रही हैं न?' },
      { speaker: 'patient', t: 31, text: 'हाँ, सुबह नाश्ते के बाद लेती हूँ। कभी-कभी भूल जाती हूँ।' },
      { speaker: 'doctor', t: 38, text: 'भूलना नहीं है। Telma 40 continue करिए, और साथ में Amlodipine 5 mg शुरू करते हैं, रात को खाने के बाद एक गोली।' },
      { speaker: 'patient', t: 52, text: 'ठीक है। और sugar की दवा?' },
      { speaker: 'doctor', t: 56, text: 'Metformin 500 वैसे ही चलेगी, सुबह और रात खाने के बाद। Fasting sugar 118 है, ठीक है।' },
      { speaker: 'doctor', t: 68, text: 'घुटनों के लिए रोज़ 15-20 मिनट धीरे-धीरे walk कीजिए, और नमक कम कीजिए — अचार, पापड़ कम।' },
      { speaker: 'patient', t: 81, text: 'चक्कर ज़्यादा हो तो?' },
      { speaker: 'doctor', t: 85, text: 'अगर चक्कर बढ़े, सीने में दर्द हो या साँस फूले, तो तुरंत hospital आइए। दो हफ़्ते बाद BP check के लिए फिर आइए।' },
    ],
    summary: {
      simple:
        "Amma's blood pressure was a little high (150/92). The doctor added one new BP tablet at night and kept her other medicines the same. Her sugar is under control. She should walk gently every day and eat less salt.",
      forHer: {
        en: 'Your blood pressure was a little high. The doctor has added one new tablet, Amlodipine, at night after dinner. Keep taking your other medicines, walk gently every day, and eat less salt.',
        hi: 'आपका BP थोड़ा high था। डॉक्टर ने रात को खाने के बाद एक नई गोली, Amlodipine, दी है। बाकी दवाइयाँ पहले जैसी लीजिए, रोज़ थोड़ा टहलिए और नमक कम खाइए।',
        ta: 'உங்கள் BP கொஞ்சம் அதிகமாக இருந்தது. இரவு சாப்பாட்டுக்குப் பிறகு Amlodipine என்ற புதிய மாத்திரையை டாக்டர் கொடுத்திருக்கிறார். மற்ற மருந்துகளை வழக்கம் போல் சாப்பிடுங்கள், தினமும் மெதுவாக நடங்கள், உப்பைக் குறையுங்கள்.',
      },
      medicines: [
        {
          name: 'Amlodipine 5 mg',
          dose: '1 tablet',
          doseLocal: ONE_TABLET,
          when: 'Night, after dinner',
          change: 'new',
          verify: true,
          quote: 'Amlodipine 5 mg शुरू करते हैं, रात को खाने के बाद एक गोली',
          schedule: [{ time: '21:00', food: 'after_dinner' }],
          purpose: FOR_BP,
        },
        {
          name: 'Telma 40',
          dose: '1 tablet',
          when: 'Morning, after breakfast',
          change: 'continue',
          verify: true,
          quote: 'Telma 40 continue करिए',
          reminderId: 'telma',
        },
        {
          name: 'Metformin 500',
          dose: '1 tablet',
          when: 'Morning and night, after meals',
          change: 'continue',
          verify: true,
          quote: 'Metformin 500 वैसे ही चलेगी, सुबह और रात खाने के बाद',
          reminderId: 'metformin',
        },
      ],
      instructions: [
        'Walk slowly for 15–20 minutes every day, for the knees.',
        'Eat less salt — fewer pickles and papads.',
        "Don't skip the morning BP tablet.",
      ],
      followUp: {
        when: followUp.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        note: 'Blood pressure check with Dr. Mehta',
      },
      warningSigns: ['Dizziness getting worse', 'Chest pain', 'Breathlessness'],
    },
  }
}

function sampleHr(n: number): number[] {
  const out: number[] = []
  let hr = 73
  for (let i = 0; i < n; i++) {
    hr += Math.round((Math.random() - 0.5) * 4)
    hr = Math.min(82, Math.max(66, hr))
    out.push(hr)
  }
  return out
}

/** Today's part of the sample story: doses already past are taken (except one), a short chat with Aashna. */
export function seedDay(state: AppState, now: Date): AppState {
  const day = dayKey(now)
  const nowMin = minutesOf(now)
  const midnight = new Date(now)
  midnight.setHours(0, 0, 0, 0)
  const doseLogs = { ...state.doseLogs }
  const events: ActivityEvent[] = []
  const hasToday = Object.keys(doseLogs).some((k) => k.startsWith(day))
  if (!hasToday) {
    for (const med of state.medicines) {
      if (med.id === SAMPLE_FORGOTTEN) continue
      for (const slot of med.schedule) {
        const t = toMinutes(slot.time)
        const late = 6 + ((t * 7) % 17)
        if (t + late + 5 > nowMin) continue
        const at = midnight.getTime() + (t + late) * 60_000
        doseLogs[doseKey(day, med.id, slot.time)] = { status: 'taken', at, by: 'elder' }
        events.push({ id: uid(), at, kind: 'dose_taken', medName: med.name, time: slot.time, by: 'elder' })
      }
    }
    if (nowMin > 7 * 60 + 15) events.push({ id: uid(), at: midnight.getTime() + (7 * 60 + 10) * 60_000, kind: 'wristband', connected: true })
    if (nowMin > 10 * 60 + 30) events.push({ id: uid(), at: midnight.getTime() + (10 * 60 + 15) * 60_000, kind: 'chat', minutes: 8 })
  }
  // A new day: the band's day starts again (yesterday's steps do not carry over), with last night's sleep.
  const awakeMin = Math.max(0, Math.min(nowMin, 22 * 60) - 6 * 60)
  const steps = Math.round(awakeMin * 5.2)
  return {
    ...state,
    doseLogs,
    events: [...events, ...state.events].sort((a, b) => b.at - a.at).slice(0, 200),
    wearable: { ...state.wearable, steps, metrics: sampleMetrics(now, steps) },
    seededDay: day,
  }
}

export function createSampleState(now: Date): AppState {
  const t = now.getTime()
  const consultation = sampleConsultation(t)
  const pastAlert: Alert = {
    id: 'alert-sample',
    kind: 'fall',
    at: t - 6 * DAY - 5 * 3_600_000,
    status: 'resolved',
    ackBy: 'Arjun',
    ackAt: t - 6 * DAY - 5 * 3_600_000 + 2 * 60_000,
    resolvedAt: t - 6 * DAY - 5 * 3_600_000 + 9 * 60_000,
  }
  const hr = sampleHr(28)
  const base: AppState = {
    version: 1,
    profile: {
      elder: {
        name: { en: 'Kamala', hi: 'कमला', ta: 'கமலா' },
        addressAs: { en: 'Kamala ji', hi: 'कमला जी', ta: 'கமலா அம்மா' },
        city: 'Jaipur',
        familyCallsHer: 'Amma',
      },
      familyUser: { name: 'Priya', relation: 'daughter', city: 'Bengaluru' },
      pairCode: 'APNE-4821',
    },
    medicines: SAMPLE_MEDICINES,
    doseLogs: {},
    contacts: SAMPLE_CONTACTS,
    alerts: [pastAlert],
    fallCheck: null,
    notices: [],
    consultations: [consultation],
    wearable: {
      source: 'simulator',
      connected: true,
      battery: 82,
      heartRate: hr[hr.length - 1],
      hrHistory: hr,
      steps: 0,
      lastSync: t,
      metrics: sampleMetrics(now, 0),
    },
    events: [
      { id: uid(), at: consultation.at + consultation.durationS * 1000, kind: 'consultation', doctor: consultation.doctor.name },
      { id: uid(), at: pastAlert.at, kind: 'alert', alertKind: 'fall' },
      { id: uid(), at: pastAlert.ackAt!, kind: 'alert_ack', by: 'Arjun' },
      { id: uid(), at: pastAlert.resolvedAt!, kind: 'alert_resolved' },
    ],
    sharing: { medicines: true, doctorVisits: true, wristband: true, chats: false },
    settings: { avatar: 'braid', elderLang: 'hi', textScale: 1, premium: false },
    seededDay: '',
  }
  return seedDay(base, now)
}
