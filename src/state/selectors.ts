import { dayKey, minutesOf, toMinutes } from './time'
import type { Alert, AppState, HealthNotice, Medicine, ScheduleSlot } from './types'
import { openNotices } from '../wearable/health'

/** A dose counts as "due" for this long after its time, then as missed (still markable as taken). */
export const DUE_WINDOW_MIN = 60

export type DoseStatus = 'taken' | 'due' | 'missed' | 'upcoming'

export interface Dose {
  key: string
  med: Medicine
  slot: ScheduleSlot
  status: DoseStatus
  takenAt?: number
}

export function doseKey(day: string, medId: string, time: string): string {
  return `${day}|${medId}|${time}`
}

export function dosesForDay(state: Pick<AppState, 'medicines' | 'doseLogs'>, now: Date): Dose[] {
  const day = dayKey(now)
  const nowMin = minutesOf(now)
  const doses: Dose[] = []
  for (const med of state.medicines) {
    for (const slot of med.schedule) {
      const key = doseKey(day, med.id, slot.time)
      const log = state.doseLogs[key]
      const at = toMinutes(slot.time)
      let status: DoseStatus
      if (log) status = 'taken'
      else if (nowMin < at) status = 'upcoming'
      else if (nowMin <= at + DUE_WINDOW_MIN) status = 'due'
      else status = 'missed'
      doses.push({ key, med, slot, status, takenAt: log?.at })
    }
  }
  return doses.sort((a, b) => toMinutes(a.slot.time) - toMinutes(b.slot.time) || a.med.name.localeCompare(b.med.name))
}

/** What Aashna should mention first: something due now, then something missed, then the next one, else nothing. */
export function headlineDose(doses: Dose[]): { kind: 'due' | 'missed' | 'next'; dose: Dose } | { kind: 'all_done' } | { kind: 'none' } {
  if (doses.length === 0) return { kind: 'none' }
  const due = doses.find((d) => d.status === 'due')
  if (due) return { kind: 'due', dose: due }
  const missed = doses.filter((d) => d.status === 'missed')
  if (missed.length) return { kind: 'missed', dose: missed[missed.length - 1] }
  const next = doses.find((d) => d.status === 'upcoming')
  if (next) return { kind: 'next', dose: next }
  return { kind: 'all_done' }
}

export function openAlert(alerts: Alert[]): Alert | undefined {
  return alerts.find((a) => a.status !== 'resolved')
}

export type Wellbeing =
  | { level: 'alert'; alert: Alert }
  | { level: 'attention'; missed: Dose[]; wristbandOff: boolean; notices: HealthNotice[] }
  | { level: 'good' }

/** The family app's one-line answer to "is Amma okay?". */
export function wellbeing(state: AppState, now: Date): Wellbeing {
  const alert = openAlert(state.alerts)
  if (alert) return { level: 'alert', alert }
  const missed = state.sharing.medicines ? dosesForDay(state, now).filter((d) => d.status === 'missed') : []
  const wristbandOff = state.sharing.wristband && !state.wearable.connected
  const notices = state.sharing.wristband ? openNotices(state.notices, now.getTime()) : []
  if (missed.length || wristbandOff || notices.length) return { level: 'attention', missed, wristbandOff, notices }
  return { level: 'good' }
}
