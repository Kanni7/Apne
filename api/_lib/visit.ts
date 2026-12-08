/* Turning the text of a doctor's visit into notes: for the family in English, for her in her own language, and who
   said what. The model sees only what speech-to-text wrote down, so it is told to leave out anything it is not sure
   of; every medicine is still marked "check against the prescription" in the app. */
import type { VisitMedicine, VisitRequest, VisitResponse, VisitSlot } from './contract.js'
import { LANGUAGES, joinList, type Lang } from './languages.js'

/** Enough for a long visit, and within Groq's free tier per request. */
export const MAX_TRANSCRIPT_CHARS = 14_000
const SLOTS: VisitSlot[] = ['morning', 'afternoon', 'evening', 'night', 'bedtime']
const FOOD: VisitMedicine['food'][] = ['after_food', 'before_food', 'empty_stomach', 'any']
const CHANGE: VisitMedicine['change'][] = ['new', 'continue', 'changed', 'stop']

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`

/** The lines the model sees: numbered, with their time; the end is cut if the visit is very long. */
export function numberedLines(lines: VisitRequest['lines']): { text: string; count: number } {
  let text = ''
  let count = 0
  for (const [i, l] of lines.entries()) {
    const row = `[${i}] (${mmss(Math.max(0, Math.round(l.t)))}) ${l.text.replace(/\s+/g, ' ').trim()}\n`
    if (text.length + row.length > MAX_TRANSCRIPT_CHARS) break
    text += row
    count++
  }
  return { text, count }
}

/** "Tamil, Hindi and English": what a visit may be spoken in: her language, and the two most doctors mix in. */
const mixOf = (lang: Lang) => joinList([...new Set<Lang>([lang, 'hi', 'en'])].map((l) => LANGUAGES[l].english), 'and')

export function buildVisitPrompt(r: VisitRequest, count: number): string {
  const language = LANGUAGES[r.lang].english
  return `You write notes from a doctor's visit in India. The patient is ${r.name}, an elderly person; the family calls her ${r.her}. Her son or daughter lives in another city and was not there. The text comes from speech recognition: it has mistakes, it may mix ${mixOf(r.lang)}, and it does not say who is speaking.

Her current medicines: ${r.medicines.length ? r.medicines.join(', ') : 'none known'}
Doctors the family knows: ${r.doctors.length ? r.doctors.join(', ') : 'none'}

Answer in JSON with these fields:
- doctor: name = the doctor's name if it is said or clearly one of the known doctors, else ""; speciality = in English if clear, else "".
- speakers: exactly ${count} entries, one per numbered line in order: "doctor" for the doctor (or a nurse), "patient" for ${r.name} or family with her. Questions about her own medicines and "Doctor mode off" (her telling the app to stop) are hers.
- simple: 2 to 4 short sentences in plain English for her son or daughter: what the doctor found (with numbers like blood pressure or sugar if said) and what changes. Call her ${r.her}.
- for_her: 2 or 3 very short sentences in ${language}, ${LANGUAGES[r.lang].notesStyle}, speaking to her (call her ${r.addressAs || r.name}, never ${r.her}): what the doctor said and what she should do. Write medicine names in English letters.
- medicines: every medicine the doctor talks about. name = as said, with strength (e.g. "Amlodipine 5 mg"); dose in English (e.g. "1 tablet"); dose_local = the dose in ${language}; when = in English (e.g. "Night, after dinner"); slots = times of day it is taken (empty if not said or if stopped); food; change = new (not in her current medicines), continue, changed (dose or time changed) or stop; purpose = short English (e.g. "for blood pressure") or ""; purpose_local = the same in ${language} or ""; quote = the doctor's exact words about it, copied from the text.
- instructions: at most 5 short things she should do, in plain English (food, walking, rest, tests to get done); not the medicines, which are listed above.
- follow_up: when = when to come back as said (e.g. "in 2 weeks"), note = what for; both "" if not said.
- warning_signs: signs that mean going to hospital at once, only if the doctor said them.

Rules: use only what is in the text. Never invent a medicine, a dose, a number or advice; when unsure, leave it out. If the text is not a doctor's visit or says almost nothing, return empty lists and say so in simple and for_her.`
}

const str = { type: 'string' }
export const VISIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['doctor', 'speakers', 'simple', 'for_her', 'medicines', 'instructions', 'follow_up', 'warning_signs'],
  properties: {
    doctor: { type: 'object', additionalProperties: false, required: ['name', 'speciality'], properties: { name: str, speciality: str } },
    speakers: { type: 'array', items: { type: 'string', enum: ['doctor', 'patient'] } },
    simple: str,
    for_her: str,
    medicines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'dose', 'dose_local', 'when', 'slots', 'food', 'change', 'purpose', 'purpose_local', 'quote'],
        properties: {
          name: str,
          dose: str,
          dose_local: str,
          when: str,
          slots: { type: 'array', items: { type: 'string', enum: SLOTS } },
          food: { type: 'string', enum: FOOD },
          change: { type: 'string', enum: CHANGE },
          purpose: str,
          purpose_local: str,
          quote: str,
        },
      },
    },
    instructions: { type: 'array', items: str },
    follow_up: { type: 'object', additionalProperties: false, required: ['when', 'note'], properties: { when: str, note: str } },
    warning_signs: { type: 'array', items: str },
  },
}

const text = (v: unknown, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.map((x) => text(x, 300)).filter(Boolean).slice(0, max) : [])
const pick = <T extends string>(v: unknown, from: T[], fallback: T): T => (from.includes(v as T) ? (v as T) : fallback)

/** The model's answer, checked field by field: anything missing or malformed becomes empty rather than an error.
    `count` is the number of lines it was shown; the rest (a very long visit) count as the doctor's. */
export function tidyVisit(raw: unknown, count: number, total: number): Omit<VisitResponse, 'ms'> {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const doctor = (o.doctor && typeof o.doctor === 'object' ? o.doctor : {}) as Record<string, unknown>
  const said = Array.isArray(o.speakers) ? o.speakers : []
  const speakers = Array.from({ length: total }, (_, i) => (i < count && said[i] === 'patient' ? 'patient' : 'doctor') as 'doctor' | 'patient')
  const medicines: VisitMedicine[] = (Array.isArray(o.medicines) ? o.medicines : [])
    .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object' && !!text((m as Record<string, unknown>).name))
    .slice(0, 12)
    .map((m) => {
      const change = pick(m.change, CHANGE, 'new')
      return {
        name: text(m.name, 80),
        dose: text(m.dose, 80),
        doseLocal: text(m.dose_local, 80),
        when: text(m.when, 120),
        slots: change === 'stop' ? [] : [...new Set((Array.isArray(m.slots) ? m.slots : []).filter((s): s is VisitSlot => SLOTS.includes(s as VisitSlot)))],
        food: pick(m.food, FOOD, 'any'),
        change,
        purpose: text(m.purpose, 80),
        purposeLocal: text(m.purpose_local, 80),
        quote: text(m.quote, 300),
      }
    })
  const fu = (o.follow_up && typeof o.follow_up === 'object' ? o.follow_up : {}) as Record<string, unknown>
  return {
    doctor: { name: text(doctor.name, 60), speciality: text(doctor.speciality, 60) },
    speakers,
    simple: text(o.simple, 800),
    forHer: text(o.for_her, 800),
    medicines,
    instructions: list(o.instructions, 6),
    followUp: text(fu.when) ? { when: text(fu.when, 80), note: text(fu.note, 160) } : null,
    warningSigns: list(o.warning_signs, 6),
  }
}
