/* From a recorded visit to the Consultation the family sees: ask for the notes (/api/visit), then fit them to the
   app: reminder times from "morning / night", medicines she already takes linked to her reminders, the transcript
   with who said what. If the notes cannot be written, the visit is kept anyway (recording and transcript), and the
   notes can be tried again later. */
import type { VisitMedicine, VisitResponse, VisitSlot } from '../../api/_lib/contract'
import { uid } from '../state/sample'
import type { AppState, Consultation, Lang, Localized, Medicine, ScheduleSlot, SummaryMedicine } from '../state/types'
import { loc } from '../i18n'
import { ApiFailure, visitNotes } from '../voice/client'
import { saysDoctorModeOff, sentences, spokenLanguages, type Piece } from './text'

/** When a reminder rings for each time of day the doctor named. */
export function scheduleFor(m: Pick<VisitMedicine, 'slots' | 'food'>): ScheduleSlot[] {
  const before = m.food === 'empty_stomach' || m.food === 'before_food'
  const at: Record<VisitSlot, ScheduleSlot> = {
    morning: before ? { time: '07:00', food: 'empty_stomach' } : { time: '08:30', food: 'after_breakfast' },
    afternoon: { time: '14:00', food: 'after_lunch' },
    evening: { time: '19:00', food: 'after_dinner' },
    night: { time: '21:00', food: 'after_dinner' },
    bedtime: { time: '22:00', food: 'bedtime' },
  }
  const out = new Map<string, ScheduleSlot>()
  for (const s of m.slots) out.set(at[s].time, at[s])
  return [...out.values()].sort((a, b) => a.time.localeCompare(b.time))
}

const norm = (name: string) => name.toLowerCase().replace(/\bmg\b/g, '').replace(/[^a-z0-9]/g, '')

/** The reminder she already has for this medicine, if any ("Telma 40" = "telma 40mg"). */
export function existingMedicine(name: string, medicines: Medicine[]): Medicine | undefined {
  const n = norm(name)
  if (!n) return undefined
  return medicines.find((m) => {
    const o = norm(m.name)
    return o === n || o.startsWith(n) || n.startsWith(o)
  })
}

function local(en: string, lang: Lang, here: string): Localized | undefined {
  if (!en && !here) return undefined
  return lang === 'en' || !here ? { en: en || here } : { en: en || here, [lang]: here }
}

export function toSummaryMedicine(m: VisitMedicine, lang: Lang, medicines: Medicine[]): SummaryMedicine {
  const mine = existingMedicine(m.name, medicines)
  const schedule = scheduleFor(m)
  return {
    name: m.name,
    dose: m.dose || '—',
    doseLocal: local(m.dose, lang, m.doseLocal),
    when: m.when || '—',
    change: m.change,
    verify: true,
    quote: m.quote || undefined,
    // Already one of her reminders and unchanged: nothing for the family to do. Changed or new: they check the
    // prescription first, then add it. Stopped: no reminder.
    reminderId: mine && m.change === 'continue' ? mine.id : undefined,
    schedule: m.change === 'stop' || (mine && m.change === 'continue') || !schedule.length ? undefined : schedule,
    purpose: local(m.purpose, lang, m.purposeLocal),
  }
}

/** The family-facing visit, from the recording and (when they could be written) the notes. */
export function buildConsultation(
  rec: { id: string; startedAt: number; durationS: number; audio: { mime: string; bytes: number } | null; pieces: Piece[] },
  notes: VisitResponse | null,
  state: AppState,
  lang: Lang,
): Consultation {
  const lines = sentences(rec.pieces)
  return {
    id: rec.id,
    at: rec.startedAt,
    durationS: rec.durationS,
    // Only a name that was said in the visit: guessing the family doctor could put the wrong name on the notes.
    doctor: { name: notes?.doctor.name || 'Doctor', speciality: notes?.doctor.speciality || '' },
    spokenLanguages: spokenLanguages(lines.map((l) => l.text), lang),
    summary: notes
      ? {
          simple: notes.simple,
          forHer: notes.forHer ? { [lang]: notes.forHer } : undefined,
          medicines: notes.medicines.map((m) => toSummaryMedicine(m, lang, state.medicines)),
          instructions: notes.instructions,
          followUp: notes.followUp ?? undefined,
          warningSigns: notes.warningSigns,
        }
      : { simple: '', medicines: [], instructions: [], warningSigns: [] },
    // "Doctor mode off" is always her, talking to the app.
    transcript: lines.map((l, i) => ({ t: l.t, text: l.text, speaker: saysDoctorModeOff(l.text, lang) ? 'patient' : (notes?.speakers[i] ?? 'doctor') })),
    audio: rec.audio ?? undefined,
    notesFailed: notes ? undefined : true,
  }
}

/** Asks for the notes of a visit's transcript. null when they could not be written. */
export async function askForNotes(lines: { t: number; text: string }[], state: AppState, lang: Lang): Promise<VisitResponse | null> {
  if (!lines.length) return null
  try {
    return await visitNotes({
      lang,
      her: state.profile.elder.familyCallsHer,
      name: state.profile.elder.name.en,
      addressAs: loc(state.profile.elder.addressAs, lang),
      medicines: state.medicines.map((m) => m.name),
      doctors: state.contacts.filter((c) => c.relation === 'doctor').map((c) => c.name.en),
      lines,
    })
  } catch (e) {
    console.warn('[doctor] notes failed:', e instanceof ApiFailure ? e.kind : e)
    return null
  }
}

/** Writes the notes of an already saved visit again (they failed the first time). */
export async function retryNotes(c: Consultation, state: AppState, lang: Lang): Promise<Consultation | null> {
  const lines = c.transcript.map((s) => ({ t: s.t, text: s.text }))
  const notes = await askForNotes(lines, state, lang)
  if (!notes) return null
  // Rebuild from the transcript lines (one piece per line keeps their times as they were).
  const rebuilt = buildConsultation(
    { id: c.id, startedAt: c.at, durationS: c.durationS, audio: c.audio ?? null, pieces: c.transcript.map((s) => ({ t: s.t, dur: 0, text: s.text })) },
    notes,
    state,
    lang,
  )
  return { ...rebuilt, doctor: notes.doctor.name ? rebuilt.doctor : c.doctor }
}

export const newVisitId = () => `visit-${uid()}`
