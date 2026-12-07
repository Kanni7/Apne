/* How the family's state travels between phones. Each top-level part of the state (medicines, alerts, events…) is
   stored in Firebase as one JSON string, so only the parts that changed are sent, and Firebase's own handling of
   arrays and empty values (it drops [], null and undefined) never touches the data. Pure, for tests. */
import type { AppState } from '../state/types'

export const SYNCED = [
  'profile',
  'medicines',
  'doseLogs',
  'contacts',
  'alerts',
  'fallCheck',
  'notices',
  'consultations',
  'wearable',
  'events',
  'sharing',
  'settings',
  'seededDay',
] as const satisfies readonly (keyof AppState)[]

export type SyncedKey = (typeof SYNCED)[number]
export type Wire = Partial<Record<SyncedKey, string>>

export function encode(state: AppState, keys: readonly SyncedKey[] = SYNCED): Wire {
  const out: Wire = {}
  for (const k of keys) out[k] = JSON.stringify(state[k])
  return out
}

/** The parts of a stored family that can be read; a part that is not valid JSON is left out. */
export function decode(raw: unknown): Partial<AppState> {
  const out: Partial<Record<SyncedKey, unknown>> = {}
  if (!raw || typeof raw !== 'object') return out as Partial<AppState>
  for (const k of SYNCED) {
    const v = (raw as Record<string, unknown>)[k]
    if (typeof v !== 'string') continue
    try {
      out[k] = JSON.parse(v)
    } catch {
      /* a damaged part: keep this phone's own */
    }
  }
  return out as Partial<AppState>
}

/** The parts whose encoded value differs from what the other side is known to have. */
export function changed(known: Wire, next: Wire): SyncedKey[] {
  return SYNCED.filter((k) => next[k] !== undefined && next[k] !== known[k])
}

/** A family's private id: 20 letters and digits, too many to guess. */
export function newFamilyId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789'
  return [...random(20)].map((b) => abc[b % abc.length]).join('')
}

/** The code the child types on their phone: 6 digits, easy to read out over a call. */
export function newCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return [...random(6)].map((b) => String(b % 10)).join('')
}

/** "482913" → "482 913", and back: spaces and dashes typed by the child are ignored. */
export const showCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`
export const cleanCode = (typed: string) => typed.replace(/\D/g, '')
