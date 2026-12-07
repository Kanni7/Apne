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
  simple: string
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
}

export interface WearableState {
  source: 'simulator' | 'ble'
  connected: boolean
  battery: number
  heartRate: number
  hrHistory: number[]
  steps: number
  lastSync: number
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
