/* Keeps the parent's phone and the family's phones in step, through Firebase Realtime Database (free tier).
   - The parent's phone creates the family the first time it opens with Firebase set up, and shows a 6-digit code.
   - A son or daughter types the code once in the family app; from then on both phones share one state, live.
   - Each phone sends only the parts it changed (wire.ts); what arrives from the other phone is applied without
     being sent back. The wristband's readings are sent at most every 15 seconds, to stay well inside the free tier.
   - Visit recordings go there too, so the family's phone can play them.
   Without the VITE_FIREBASE_* settings none of this runs and the app works on its own, as before. */
import type { Database } from 'firebase/database'
import { useSyncExternalStore } from 'react'
import { seedDay } from '../state/sample'
import { getState, onStateChange, setState, upgrade } from '../state/store'
import { dayKey } from '../state/time'
import type { AppState } from '../state/types'
import { changed, cleanCode, decode, encode, newCode, newFamilyId, type SyncedKey, type Wire } from './wire'

const env = import.meta.env
const CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
}
export const syncConfigured = !!(CONFIG.apiKey && CONFIG.databaseURL && CONFIG.projectId)

const LINK_KEY = 'apne:family'
const CODE_DAYS = 7
const WEARABLE_EVERY_MS = 15_000
const SEND_AFTER_MS = 300

interface Link {
  id: string
  /** only on the parent's phone: the code it shows */
  code?: string
  codeExpires?: number
}

export type SyncPhase = 'off' | 'connecting' | 'live' | 'offline' | 'error'

export interface SyncStatus {
  phase: SyncPhase
  linked: boolean
  /** the code to show, on the parent's phone */
  code: string | null
  /** why it is not working, in plain words */
  error: string | null
}

/* ------------------------------------------------------------------ status, for the screens */

let status: SyncStatus = { phase: 'off', linked: !!readLink(), code: readLink()?.code ?? null, error: null }
const statusListeners = new Set<() => void>()
function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  for (const l of statusListeners) l()
}
export function useSync(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l)
      return () => statusListeners.delete(l)
    },
    () => status,
  )
}

function readLink(): Link | null {
  try {
    const l = JSON.parse(localStorage.getItem(LINK_KEY) ?? 'null') as Link | null
    return l && typeof l.id === 'string' ? l : null
  } catch {
    return null
  }
}
function saveLink(l: Link | null) {
  if (l) localStorage.setItem(LINK_KEY, JSON.stringify(l))
  else localStorage.removeItem(LINK_KEY)
  setStatus({ linked: !!l, code: l?.code ?? null })
}

/* ------------------------------------------------------------------ Firebase, loaded only when set up */

type Fb = typeof import('firebase/database') & { db: Database }
let fbReady: Promise<Fb> | null = null

function firebase(): Promise<Fb> {
  fbReady ??= (async () => {
    const [{ initializeApp }, auth, database] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/database')])
    const app = initializeApp(CONFIG)
    // Anonymous sign-in: no account for her or the family, but the database only answers signed-in apps.
    await auth.signInAnonymously(auth.getAuth(app))
    return { ...database, db: database.getDatabase(app) }
  })()
  fbReady.catch(() => (fbReady = null))
  return fbReady
}

function explain(e: unknown): string {
  const code = (e as { code?: string }).code ?? ''
  if (code.includes('admin-restricted-operation') || code.includes('operation-not-allowed')) return 'Anonymous sign-in is not switched on in Firebase.'
  if (code.includes('network')) return 'No internet.'
  if (/permission/i.test(code) || /permission/i.test((e as Error).message ?? '')) return 'The database rules do not allow this.'
  return (e as Error).message || 'Sync failed.'
}

/* ------------------------------------------------------------------ the live link */

let known: Wire = {}
const pending = new Set<SyncedKey>()
let sendTimer = 0
let lastWearableSent = 0
let attached: { id: string; stop: () => void } | null = null
let isParent = false

function sendSoon() {
  clearTimeout(sendTimer)
  sendTimer = window.setTimeout(() => void send(), SEND_AFTER_MS)
}

async function send() {
  if (!attached || !pending.size) return
  const id = attached.id
  const now = Date.now()
  const keys = [...pending].filter((k) => k !== 'wearable' || now - lastWearableSent >= WEARABLE_EVERY_MS)
  // The wristband waits for its next turn.
  if (pending.has('wearable') && !keys.includes('wearable')) window.setTimeout(sendSoon, WEARABLE_EVERY_MS - (now - lastWearableSent))
  if (!keys.length) return
  const wire = encode(getState(), keys)
  for (const k of keys) pending.delete(k)
  if (keys.includes('wearable')) lastWearableSent = now
  // Known before it is sent: Firebase echoes a write back at once, and that echo must not count as news.
  Object.assign(known, wire)
  try {
    const fb = await firebase()
    await fb.update(fb.ref(fb.db, `families/${id}/state`), wire)
  } catch (e) {
    console.warn('[sync] could not send:', explain(e))
    for (const k of keys) pending.add(k)
    window.setTimeout(sendSoon, 5000)
  }
}

onStateChange((_prev, next, origin) => {
  if (origin !== 'local' || !attached) return
  const wire = encode(next)
  for (const k of changed(known, wire)) pending.add(k)
  if (pending.size) sendSoon()
})

/** What arrives from the other phone. The first time, the family's stored state replaces this phone's (it is the
    family's); later, only the parts that changed, and never a part this phone is about to send. */
function receive(raw: unknown, first: boolean) {
  const incoming = raw && typeof raw === 'object' ? (raw as Wire) : {}
  const keys = changed(known, incoming).filter((k) => !pending.has(k))
  Object.assign(known, incoming)
  if (!keys.length) return
  const parts = decode(Object.fromEntries(keys.map((k) => [k, incoming[k]])))
  setState((s) => upgrade({ ...s, ...parts } as AppState), 'remote')
  // A new day on the parent's phone: the day starts there, and the other phones get it from it.
  if (first && isParent && getState().seededDay !== dayKey(new Date())) setState((s) => seedDay(s, new Date()))
}

async function attach(id: string) {
  attached?.stop()
  known = {}
  pending.clear()
  setStatus({ phase: 'connecting', error: null })
  const fb = await firebase()
  const stateRef = fb.ref(fb.db, `families/${id}/state`)
  let first = true
  const offState = fb.onValue(
    stateRef,
    (snap) => {
      const raw = snap.val()
      if (first && raw === null) {
        // A new family, or one whose data was cleared: this phone's state becomes the family's.
        if (isParent) {
          for (const k of changed({}, encode(getState()))) pending.add(k)
          sendSoon()
        } else setStatus({ phase: 'error', error: "The parent's phone has not shared anything yet." })
      } else receive(raw, first)
      first = false
    },
    (e) => setStatus({ phase: 'error', error: explain(e) }),
  )
  const offConn = fb.onValue(fb.ref(fb.db, '.info/connected'), (snap) => {
    if (status.phase !== 'error') setStatus({ phase: snap.val() ? 'live' : 'offline' })
  })
  attached = {
    id,
    stop: () => {
      offState()
      offConn()
    },
  }
  if (isParent) void shareWaitingRecordings()
}

/** The parent's phone: a code the family can use for the next week. */
async function freshCode(link: Link): Promise<Link> {
  if (link.code && (link.codeExpires ?? 0) > Date.now() + 86_400_000) return link
  const fb = await firebase()
  for (let i = 0; i < 6; i++) {
    const code = newCode()
    const codeRef = fb.ref(fb.db, `codes/${code}`)
    const taken = await fb.get(codeRef).then(
      (s) => s.exists() && s.val()?.family !== link.id,
      () => false, // an expired code of another family cannot be read: try to take it
    )
    if (taken) continue
    const expires = Date.now() + CODE_DAYS * 86_400_000
    try {
      await fb.set(codeRef, { family: link.id, expires })
      return { ...link, code, codeExpires: expires }
    } catch {
      /* someone else's code: try another */
    }
  }
  throw new Error('Could not make a family code.')
}

/** Starts syncing on this phone. parent: the parent's phone (or the laptop showing both phones), which creates the
    family and shows its code. */
export async function startSync(parent: boolean): Promise<void> {
  isParent = parent
  if (!syncConfigured) return setStatus({ phase: 'off' })
  try {
    let link = readLink()
    if (!link && parent) link = { id: newFamilyId() }
    if (!link) return setStatus({ phase: 'off' })
    await attach(link.id)
    if (parent) saveLink(await freshCode(link))
  } catch (e) {
    console.warn('[sync]', e)
    setStatus({ phase: 'error', error: explain(e) })
  }
}

/** The family's phone joins with the code the parent's phone shows. Returns an error to show, or null. */
export async function joinFamily(typed: string): Promise<string | null> {
  const code = cleanCode(typed)
  if (code.length !== 6) return 'The code has 6 digits.'
  try {
    const fb = await firebase()
    const snap = await fb.get(fb.ref(fb.db, `codes/${code}`)).catch(() => null)
    const found = snap?.val() as { family?: string; expires?: number } | null
    if (!found?.family || (found.expires ?? 0) < Date.now()) return 'That code is not right, or it has expired. Ask for the code on her phone again.'
    isParent = false
    saveLink({ id: found.family })
    await attach(found.family)
    return null
  } catch (e) {
    return explain(e)
  }
}

/** This phone stops sharing (it keeps what it has). */
export function leaveFamily() {
  attached?.stop()
  attached = null
  saveLink(null)
  setStatus({ phase: 'off', error: null })
}

/* ------------------------------------------------------------------ doctor-visit recordings */

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

/** Sends a visit's recording to the family (about 2 MB for 10 minutes). Marks the visit once it is there. */
export async function shareRecording(visitId: string, audio: Blob): Promise<void> {
  if (!attached) return
  try {
    const fb = await firebase()
    await fb.set(fb.ref(fb.db, `families/${attached.id}/audio/${visitId}`), { mime: audio.type, data: await toBase64(audio) })
    setState((s) => ({ ...s, consultations: s.consultations.map((c) => (c.id === visitId && c.audio ? { ...c, audio: { ...c.audio, shared: true } } : c)) }))
  } catch (e) {
    console.warn('[sync] recording not shared yet:', explain(e))
  }
}

/** Recordings made while there was no link or no internet. */
async function shareWaitingRecordings() {
  const { loadVisitAudio } = await import('../doctor/audioStore')
  for (const c of getState().consultations) {
    if (!c.audio || c.audio.shared) continue
    const blob = await loadVisitAudio(c.id).catch(() => undefined)
    if (blob) await shareRecording(c.id, blob)
  }
}

/** A recording from the family's store, for a phone that did not make it. */
export async function fetchRecording(visitId: string): Promise<Blob | null> {
  if (!attached) return null
  const fb = await firebase()
  const v = (await fb.get(fb.ref(fb.db, `families/${attached.id}/audio/${visitId}`))).val() as { mime?: string; data?: string } | null
  if (!v?.data) return null
  return (await fetch(`data:${v.mime || 'audio/webm'};base64,${v.data}`)).blob()
}
