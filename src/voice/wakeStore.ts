/* Hands-free on this phone: on or off, and her voice samples for "Hi Aashna". Kept on this phone only (its own
   localStorage key, not the app state), so they are never shared with the family app or sent anywhere. */
import { useSyncExternalStore } from 'react'
import type { WakeModel } from './wakeword'

const KEY = 'apne:wake'

export interface WakeSettings {
  on: boolean
  model: WakeModel | null
}

function validModel(m: unknown): m is WakeModel {
  const v = m as WakeModel | null
  return (
    !!v &&
    Array.isArray(v.templates) &&
    v.templates.length >= 2 &&
    v.templates.every((t) => Array.isArray(t) && t.length > 0 && t.every((f) => Array.isArray(f) && f.length === 26)) &&
    Array.isArray(v.levels) &&
    v.levels.length === v.templates.length &&
    Array.isArray(v.floor) &&
    v.floor.length === 26 &&
    typeof v.threshold === 'number' &&
    v.threshold > 0
  )
}

function load(): WakeSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { on?: unknown; model?: unknown } | null
    if (v && validModel(v.model)) return { on: v.on === true, model: v.model }
  } catch {
    // unreadable: start afresh
  }
  return { on: false, model: null }
}

let current = load()
const listeners = new Set<() => void>()

function set(next: WakeSettings) {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // storage full or blocked: it still works until the page is closed
  }
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    current = load()
    listeners.forEach((l) => l())
  })

export const wakeActions = {
  /** Her new samples; hands-free turns on with them. */
  save(model: WakeModel) {
    set({ on: true, model })
  },
  setOn(on: boolean) {
    set({ ...current, on: on && !!current.model })
  },
}

export function useWake(): WakeSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
