import { AASHNA_LOOKS, type AashnaLook } from '../state/types'
import { useSyncExternalStore } from 'react'
import type { WakeModel } from './wakeword'

// Aashna keeps the original key so her existing enrolment continues working.
const storageKey = (look: AashnaLook) => look === 'braid' ? 'apne:wake' : 'apne:wake:' + look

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

function load(look: AashnaLook): WakeSettings {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey(look)) ?? 'null') as { on?: unknown; model?: unknown } | null
    if (v && validModel(v.model)) return { on: v.on === true, model: v.model }
  } catch {
    // unreadable: start afresh
  }
  return { on: false, model: null }
}

const profiles = new Map<AashnaLook, WakeSettings>()
function profile(look: AashnaLook): WakeSettings {
  const saved = profiles.get(look) ?? load(look)
  profiles.set(look, saved)
  return saved
}
const listeners = new Set<() => void>()

function set(look: AashnaLook, next: WakeSettings) {
  profiles.set(look, next)
  try {
    localStorage.setItem(storageKey(look), JSON.stringify(next))
  } catch {
    // storage full or blocked: it still works until the page is closed
  }
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === null) profiles.clear()
    else {
      const look = AASHNA_LOOKS.find(item => storageKey(item) === e.key)
      if (!look) return
      profiles.delete(look)
    }
    listeners.forEach((l) => l())
  })

export const wakeActions = {
  /** Her new samples; hands-free turns on with them. */
  save(look: AashnaLook, model: WakeModel) {
    set(look, { on: true, model })
  },
  setOn(look: AashnaLook, on: boolean) {
    const current = profile(look)
    set(look, { ...current, on: on && !!current.model })
  },
}

export function useWake(look: AashnaLook): WakeSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => profile(look),
  )
}
