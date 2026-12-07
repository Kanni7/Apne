/* What Aashna is told about the parent on each turn, and which words the speech recogniser should listen for. */
import type { ChatContext } from '../../api/_lib/contract'
import { loc } from '../i18n'
import { dosesForDay } from '../state/selectors'
import { clockLabel, hhmmOf, longDate, toMinutes } from '../state/time'
import { manOf, type AppState, type Lang } from '../state/types'

const DAY = 86_400_000

export function buildChatContext(state: AppState, lang: Lang, now: Date): ChatContext {
  const doses = dosesForDay(state, now)
  const en = (hhmm: string) => clockLabel(hhmm, 'en')
  const medicines = state.medicines.map((m) => ({
    id: m.id,
    name: m.name,
    purpose: m.purpose.en,
    doses: doses.filter((d) => d.med.id === m.id).map((d) => ({ time: en(d.slot.time), status: d.status })),
  }))
  const due = doses.find((d) => d.status === 'due')
  const upcoming = doses.find((d) => d.status === 'upcoming')
  const nextDose = due ? `${due.med.name}, due now (since ${en(due.slot.time)})` : upcoming ? `${upcoming.med.name} at ${en(upcoming.slot.time)}` : null
  const visit = state.consultations[0]
  const man = manOf(state.settings.avatar)
  return {
    companion: man ? { name: loc(man.name, lang), man: true } : { name: 'Aashna', man: false },
    addressAs: loc(state.profile.elder.addressAs, lang),
    city: state.profile.elder.city,
    now: `${longDate(now, 'en')}, ${en(hhmmOf(now))}`,
    medicines,
    nextDose,
    missedDoses: doses.filter((d) => d.status === 'missed').map((d) => `${d.med.name} at ${en(d.slot.time)}`),
    contacts: state.contacts.map((c) => ({ id: c.id, name: loc(c.name, lang), relation: c.relation, city: c.city })),
    wristband: state.wearable.connected ? 'connected' : 'not connected',
    health: state.wearable.connected ? healthLine(state) : undefined,
    lastVisit: visit ? { doctor: visit.doctor.name, daysAgo: Math.max(0, Math.round((now.getTime() - visit.at) / DAY)), summary: visit.summary.simple } : undefined,
  }
}

/** The band's readings for Aashna, in one line of plain English. */
function healthLine(state: AppState): string {
  const w = state.wearable
  const m = w.metrics
  const h = (min: number) => `${Math.floor(min / 60)} h ${min % 60} min`
  return [
    `heart rate now ${w.heartRate} bpm (resting ${m.restingHr})`,
    `${w.steps.toLocaleString('en-IN')} steps today (${m.distanceKm.toFixed(1)} km), ${m.exercise.now} of ${m.exercise.goal} minutes of brisk walking`,
    `slept ${h(m.sleep.minutes)} last night, ${clockLabel(m.sleep.bedtime, 'en')} to ${clockLabel(m.sleep.wake, 'en')}, woke ${m.sleep.awakenings} time(s)`,
    `blood oxygen ${m.spo2}%`,
    `heart rhythm ${m.rhythmRegular ? 'regular' : 'irregular'}`,
    `walking steadiness ${m.steadiness.replace('_', ' ')}`,
  ].join('; ')
}

/** Names the recogniser should expect: Aashna (or Beta or Karan), the family, the medicines. Sarvam accepts up to 50. */
export function keytermsFor(state: AppState, lang: Lang): string[] {
  const terms = new Set<string>(['Aashna', 'APNE', 'Doctor mode'])
  if (lang !== 'en') terms.add(lang === 'hi' ? 'आशना' : 'ஆஷ்னா')
  const man = manOf(state.settings.avatar)
  if (man) {
    terms.add(man.name.en)
    terms.add(loc(man.name, lang))
  }
  for (const c of state.contacts) {
    terms.add(c.name.en)
    terms.add(loc(c.name, lang))
  }
  for (const m of state.medicines) terms.add(m.name)
  return [...terms].slice(0, 50)
}

/** "I took it" means the dose of that medicine closest to now that is not yet taken. */
export function slotToMark(state: AppState, medicineId: string, now: Date): string | null {
  const open = dosesForDay(state, now).filter((d) => d.med.id === medicineId && d.status !== 'taken')
  if (!open.length) return null
  const nowMin = now.getHours() * 60 + now.getMinutes()
  open.sort((a, b) => Math.abs(toMinutes(a.slot.time) - nowMin) - Math.abs(toMinutes(b.slot.time) - nowMin))
  return open[0].slot.time
}
