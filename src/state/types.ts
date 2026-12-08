import type { VoiceId } from '../../api/_lib/contract'
export const LANGS = ['en', 'hi', 'ta'] as const

export type Lang = (typeof LANGS)[number]

export const AASHNA_LOOKS = ['braid', 'curls', 'bob', 'bun', 'ponytail', 'beta', 'karan'] as const
export type AashnaLook = typeof AASHNA_LOOKS[number]

/** Each picture is a character with a voice of its own, so the voice always matches the face and there is nothing
    to choose: on Premium the character's own Sarvam voice, on Free the phone's own voice (a man's for Beta and Karan). */
export const LOOK_VOICE = {
  braid: 'roopa',
  curls: 'ishita',
  bob: 'ritu',
  bun: 'shalini',
  ponytail: 'suman',
  beta: 'shubh',
  karan: 'ratan',
} as const satisfies Record<AashnaLook, VoiceId>

/** The men. With one of their pictures the companion is that man instead of Aashna: he calls himself by his name
    and speaks Hindi as a man. */
export const MEN = {
  beta: { name: { en: 'Beta', hi: 'बेटा', ta: 'பேட்டா' } },
  karan: { name: { en: 'Karan', hi: 'करण', ta: 'கரண்' } },
} as const satisfies Partial<Record<AashnaLook, { name: Localized }>>
export const AVATAR_NAMES = {
  braid: { en: 'Aashna', hi: 'आशना', ta: 'ஆஷ்னா' },
  curls: { en: 'Shruti', hi: 'श्रुति', ta: 'ஸ்ருதி' },
  bob: { en: 'Hermina', hi: 'हर्मिना', ta: 'ஹெர்மினா' },
  bun: { en: 'Ana', hi: 'आना', ta: 'ஆனா' },
  ponytail: { en: 'Noor', hi: 'नूर', ta: 'நூர்' },
  beta: MEN.beta.name,
  karan: MEN.karan.name,
} as const satisfies Record<AashnaLook, Localized>

export type ManLook = keyof typeof MEN

export function manOf(look: AashnaLook): (typeof MEN)[ManLook] | null {
  return look in MEN ? MEN[look as ManLook] : null
}

/** Text that exists in one or more languages; `en` is the fallback. */
export type Localized = Partial<Record<Lang, string>> & { en: string }

export type FoodTiming = 'after_breakfast' | 'after_lunch' | 'after_dinner' | 'bedtime' | 'empty_stomach'

export interface ScheduleSlot {
  /** 24-hour "HH:MM" */
  time: string
  food: FoodTiming
}

export interface Medicine {
  id: string
  /** Brand names stay in Latin script in every language, as people say them. */
  name: string
  dose: Localized
  purpose: Localized
  schedule: ScheduleSlot[]
  /** Accent colour of the pill icon, so it can be recognised by colour too. */
  color: string
  source: 'family' | 'consultation'
}

export interface DoseLog {
  status: 'taken'
  at: number
  by: 'elder' | 'family'
}

export type RelationKey = 'daughter' | 'son' | 'doctor' | 'neighbour'

export interface Contact {
  id: string
  name: Localized
  relation: RelationKey
  city?: string
  phone: string
  color: string
  /** Demo contacts never dial a real number. */
  demo: boolean
}

export type AlertKind = 'sos' | 'fall'

export interface Alert {
  id: string
  kind: AlertKind
  at: number
  status: 'active' | 'acknowledged' | 'resolved'
  ackBy?: string
  ackAt?: number
  resolvedAt?: number
}

/** Something the wristband noticed that is not an emergency but should not wait: the family is told (when she shares
    the wristband) and Aashna tells her what to do. */
export type HealthNoticeKind = 'spo2_low' | 'rhythm_irregular' | 'steadiness_low'

export interface HealthNotice {
  id: string
  kind: HealthNoticeKind
  at: number
  /** the reading, e.g. "89%" */
  value: string
  /** her answer on her phone */
  her?: 'ok' | 'call'
  /** a family member has seen it */
  seenBy?: string
  seenAt?: number
}

export interface FallCheck {
  id: string
  startedAt: number
  seconds: number
}

export type ActivityEvent =
  | { id: string; at: number; kind: 'dose_taken'; medName: string; time: string; by: 'elder' | 'family' }
  | { id: string; at: number; kind: 'chat'; minutes: number }
  | { id: string; at: number; kind: 'fall_ok' }
  | { id: string; at: number; kind: 'alert'; alertKind: AlertKind }
  | { id: string; at: number; kind: 'alert_ack'; by: string }
  | { id: string; at: number; kind: 'alert_resolved' }
  | { id: string; at: number; kind: 'consultation'; doctor: string }
  | { id: string; at: number; kind: 'wristband'; connected: boolean }
  | { id: string; at: number; kind: 'reminder_added'; medName: string }
  | { id: string; at: number; kind: 'health'; notice: HealthNoticeKind; value: string }

export interface TranscriptSegment {
  speaker: 'doctor' | 'patient'
  /** seconds from the start of the recording */
  t: number
  text: string
}

export interface SummaryMedicine {
  name: string
  dose: string
  /** The dose in the parent's languages, for her reminder. */
  doseLocal?: Localized
  when: string
  change: 'new' | 'continue' | 'changed' | 'stop'
  /** Always true for AI-extracted medicines until a person checks the prescription. */
  verify: boolean
  /** The words in the transcript this item came from. */
  quote?: string
  /** Set once the family turned it into a reminder. */
  reminderId?: string
  schedule?: ScheduleSlot[]
  purpose?: Localized
}

export interface ConsultationSummary {
  /** for the family, in English */
  simple: string
  /** for her, in her language, as Aashna says it */
  forHer?: Partial<Record<Lang, string>>
  medicines: SummaryMedicine[]
  instructions: string[]
  followUp?: { when: string; note: string }
  warningSigns: string[]
}

export interface Consultation {
  id: string
  at: number
  durationS: number
  doctor: { name: string; speciality: string }
  spokenLanguages: string[]
  summary: ConsultationSummary
  transcript: TranscriptSegment[]
  /** The recording, kept in this browser's IndexedDB under the visit's id (src/doctor/audioStore.ts). */
  audio?: { mime: string; bytes: number; shared?: boolean }
  /** The visit was recorded but the notes could not be written (no internet, service busy): they can be tried again. */
  notesFailed?: boolean
}

/** What a smartwatch such as the Apple Watch measures besides the live heart rate. Simulated
    (src/wearable/metrics.ts) until the teammate's band sends real readings. */
export interface WatchMetrics {
  /** Blood oxygen, %, the latest spot reading. */
  spo2: number
  /** Lowest steady heart rate today, bpm. */
  restingHr: number
  /** Heart rate variability overnight (SDNN), ms. */
  hrv: number
  /** Breaths per minute while asleep. */
  respiratoryRate: number
  /** Wrist temperature last night against her usual, °C. */
  wristTempDelta: number
  /** False when the band's rhythm check found signs of an irregular rhythm (like AFib). */
  rhythmRegular: boolean
  /** Walking steadiness, from how she walks: a fall-risk sign. */
  steadiness: 'ok' | 'low' | 'very_low'
  /** Sound around her, dB, the latest reading. */
  noiseDb: number
  /** Today's activity: active calories (Move), brisk minutes (Exercise), hours with a minute of standing (Stand). */
  distanceKm: number
  move: { now: number; goal: number }
  exercise: { now: number; goal: number }
  stand: { now: number; goal: number }
  /** Last night. Times are "HH:MM", 24-hour. */
  sleep: { minutes: number; deepMin: number; remMin: number; awakenings: number; bedtime: string; wake: string }
}

export interface WearableState {
  source: 'simulator' | 'ble'
  connected: boolean
  battery: number
  heartRate: number
  hrHistory: number[]
  steps: number
  lastSync: number
  metrics: WatchMetrics
}

/** What the parent lets the family see. Emergency alerts are always shared, for safety. */
export interface Sharing {
  medicines: boolean
  doctorVisits: boolean
  wristband: boolean
  chats: boolean
}

export interface Profile {
  elder: {
    name: Localized
    /** How Aashna addresses her, with the respectful form for each language. */
    addressAs: Localized
    city: string
    /** What the family calls her. */
    familyCallsHer: string
  }
  familyUser: { name: string; relation: RelationKey; city: string }
  pairCode: string
}

export interface AppState {
  version: 1
  profile: Profile
  medicines: Medicine[]
  /** key: dayKey|medicineId|HH:MM */
  doseLogs: Record<string, DoseLog>
  contacts: Contact[]
  alerts: Alert[]
  fallCheck: FallCheck | null
  /** what the wristband noticed, newest first */
  notices: HealthNotice[]
  consultations: Consultation[]
  wearable: WearableState
  events: ActivityEvent[]
  sharing: Sharing
  /** premium = Premium, paid for by the family. Without it the voice is always "phone". */
  /** premium: Sarvam listens and each character speaks in its own Sarvam voice (LOOK_VOICE). */
  settings: { avatar: AashnaLook; elderLang: Lang; textScale: 1 | 1.15; premium: boolean }
  /** The local day the demo was last seeded for. */
  seededDay: string
}
