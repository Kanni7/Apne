/* The wire contract between the APNE app and its server functions: types and a few constants, no server code,
   so the browser can import it too. */

import type { Lang, ScriptLang } from './languages.js'

export type { Lang }

/** The characters' Sarvam voices, one per picture (src/state/types.ts LOOK_VOICE). Which Sarvam speaker each one is
    lives on the server (api/_lib/sarvam.ts). */
export type VoiceId = 'roopa' | 'ishita' | 'ritu' | 'shalini' | 'suman' | 'shubh' | 'ratan'
export const VOICE_IDS: readonly VoiceId[] = ['roopa', 'ishita', 'ritu', 'shalini', 'suman', 'shubh', 'ratan']
export const DEFAULT_VOICE: VoiceId = 'roopa'

/** Who writes down what she said. Sarvam is Premium; Groq Whisper (free tier) stands in on the free plan when
    the browser has no speech recognition of its own. */
export type SttEngine = 'sarvam' | 'whisper'

export interface SttResponse {
  text: string
  /** Sarvam's code for the language it heard, e.g. "hi-IN". */
  language: string | null
  ms: number
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  text: string
}

/** What Aashna knows about this person right now. Kept small: it is sent with every turn. */
export interface ChatContext {
  /** Who is talking with her: Aashna, or one of the men (Beta, Karan) when the family picked his picture. Left out,
      it is Aashna. */
  companion?: { name: string; man: boolean }
  /** On Premium she may switch to any language; on Free only to the free ones. Left out, Free. */
  premium?: boolean
  addressAs: string
  city: string
  /** Local date and time, already formatted, e.g. "Sunday 6 December, 10:42 AM". */
  now: string
  medicines: { id: string; name: string; purpose: string; doses: { time: string; status: 'taken' | 'due' | 'missed' | 'upcoming' }[] }[]
  /** Worked out on the phone so the model never has to order times itself, e.g. "Shelcal 500 at 2:00 PM". */
  nextDose: string | null
  /** Doses whose time has passed without being taken, e.g. ["Shelcal 500 at 2:00 PM"]. */
  missedDoses: string[]
  contacts: { id: string; name: string; relation: string; city?: string }[]
  wristband: 'connected' | 'not connected'
  /** The band's readings in one line, e.g. "heart rate now 74 bpm; 2,310 steps today; slept 6 h 50 min…". Left out when
      the band is not connected. */
  health?: string
  lastVisit?: { doctor: string; daysAgo: number; summary: string }
}

export interface ChatRequest {
  text: string
  lang: Lang
  history: ChatTurn[]
  context: ChatContext
}

export type Screen = 'home' | 'medicines' | 'family' | 'doctor' | 'games' | 'settings'

export type Action =
  | { type: 'call'; contactId: string }
  | { type: 'open'; screen: Screen }
  | { type: 'mark_taken'; medicineId: string }
  | { type: 'doctor_mode'; on: boolean }
  | { type: 'set_language'; lang: Lang }
  | { type: 'sos' }

export interface ChatResponse {
  reply: string
  action: Action | null
  ms: number
}

export interface TtsRequest {
  text: string
  lang: Lang
  voice?: VoiceId
  /** 0.5–2.0. Left out, each voice uses the speed it was chosen at. */
  pace?: number
}

/** English words (mostly medicine names) to be written in her language's own letters the way they are said in English,
    so the phone's own voice for her language says them as English words: "Shelcal" → "शेलकैल". */
export interface SpellRequest {
  lang: ScriptLang
  words: string[]
}

export interface SpellResponse {
  /** lower-cased word → its spelling; a word the model could not spell is left out */
  spelled: Record<string, string>
}

/** A recorded doctor's visit, as text, to be turned into notes. Speech-to-text does not say who is speaking, so the
    model also decides that, line by line. */
export interface VisitRequest {
  /** the parent's language: the notes for her are written in it */
  lang: Lang
  /** what the family calls her, e.g. "Amma" */
  her: string
  /** her name, e.g. "Kamala" */
  name: string
  /** how Aashna addresses her, in her language, e.g. "कमला जी" */
  addressAs: string
  /** the medicines she already takes, so new ones can be told apart */
  medicines: string[]
  /** doctors the family knows, e.g. ["Dr. Mehta"] */
  doctors: string[]
  /** the visit, sentence by sentence; t = seconds from the start */
  lines: { t: number; text: string }[]
}

/** Times of day a medicine is taken; the app turns them into reminder times. */
export type VisitSlot = 'morning' | 'afternoon' | 'evening' | 'night' | 'bedtime'

export interface VisitMedicine {
  name: string
  /** e.g. "1 tablet" */
  dose: string
  /** the dose in her language */
  doseLocal: string
  /** e.g. "Night, after dinner" */
  when: string
  slots: VisitSlot[]
  food: 'after_food' | 'before_food' | 'empty_stomach' | 'any'
  change: 'new' | 'continue' | 'changed' | 'stop'
  /** e.g. "for blood pressure", or "" */
  purpose: string
  purposeLocal: string
  /** the doctor's words this came from */
  quote: string
}

export interface VisitResponse {
  doctor: { name: string; speciality: string }
  /** who said each line of the request, in the same order */
  speakers: ('doctor' | 'patient')[]
  /** for the family, in English */
  simple: string
  /** for her, in her language, as Aashna would say it */
  forHer: string
  medicines: VisitMedicine[]
  instructions: string[]
  followUp: { when: string; note: string } | null
  warningSigns: string[]
  ms: number
}

export interface ApiError {
  error: string
  kind: 'bad_request' | 'rate_limit' | 'upstream' | 'config'
}
