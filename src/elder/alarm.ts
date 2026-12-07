/* Medicine reminders that ring. A dose rings from its time until she takes it, snoozes it, or its hour runs out (then
   it is "missed", and the family's app says so). Snoozes belong to this phone only. For the demo, the presenter can
   make the next dose ring now (stage panel), without waiting for its time. */
import { useSyncExternalStore } from 'react'
import type { Dose } from '../state/selectors'

export const SNOOZE_MIN = 10
/** While a reminder stays on screen, Aashna says it again this often (and at most this many times in all). */
export const REPEAT_MS = 4 * 60_000
export const MAX_SAYS = 3

interface AlarmState {
  /** dose key → snoozed until (ms) */
  snoozed: Record<string, number>
  /** doses the presenter made ring now */
  forced: string[]
}

const KEY = 'apne:alarm'

function load(): AlarmState {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AlarmState | null
    if (s && typeof s.snoozed === 'object' && Array.isArray(s.forced)) return s
  } catch {
    /* fresh */
  }
  return { snoozed: {}, forced: [] }
}

let state: AlarmState = typeof localStorage === 'undefined' ? { snoozed: {}, forced: [] } : load()
const listeners = new Set<() => void>()

function set(next: AlarmState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* in memory only */
  }
  for (const l of listeners) l()
}

export function useAlarmState(): AlarmState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

/** The doses that should be ringing now. Pure. */
export function ringing(doses: Dose[], alarm: AlarmState, nowMs: number): Dose[] {
  return doses.filter((d) => {
    if (d.status === 'taken') return false
    if ((alarm.snoozed[d.key] ?? 0) > nowMs) return false
    return d.status === 'due' || alarm.forced.includes(d.key)
  })
}

export const alarmActions = {
  snooze(keys: string[], nowMs = Date.now()) {
    const until = nowMs + SNOOZE_MIN * 60_000
    const snoozed = { ...state.snoozed }
    for (const k of keys) snoozed[k] = until
    // Old snoozes are forgotten so the list never grows.
    for (const [k, v] of Object.entries(snoozed)) if (v < nowMs - 86_400_000) delete snoozed[k]
    set({ snoozed, forced: state.forced.filter((k) => !keys.includes(k)) })
  },

  /** Demo: ring this dose now. */
  ringNow(key: string) {
    const { [key]: _gone, ...snoozed } = state.snoozed
    set({ snoozed, forced: [...state.forced.filter((k) => k !== key), key] })
  },

  /** Taken (or the day moved on): it stops being forced. */
  forget(keys: string[]) {
    if (!keys.some((k) => state.forced.includes(k))) return
    set({ ...state, forced: state.forced.filter((k) => !keys.includes(k)) })
  },
}
