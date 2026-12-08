/* The family's shared state. It lives in this browser (localStorage) and is mirrored between tabs with a
   BroadcastChannel, so both phones on the demo stage, or two tabs, stay in sync. With Firebase set up, src/sync/
   shares it with the family's other phones too, through onStateChange. */
import { useSyncExternalStore } from 'react'
import { forPlan, isLang, onPlan } from '../../api/_lib/languages'
import { createSampleState, seedDay, uid } from './sample'
import { doseKey } from './selectors'
import { dayKey } from './time'
import { AASHNA_LOOKS, type AashnaLook } from './types'
import type { ActivityEvent, AlertKind, AppState, Consultation, Lang, Sharing, WearableState } from './types'
import { sampleMetrics } from '../wearable/metrics'
import { clearVisitAudio } from '../doctor/audioStore'
import { newNotices } from '../wearable/health'

const STORAGE_KEY = 'apne:v1'

/** A state saved by an older version of the app (on this phone, or on the other phone of the family) with the
    defaults of what was added since. */
export function upgrade(parsed: AppState, now = new Date()): AppState {
  // Settings added after a phone first saved its state get their defaults.
  const premium = parsed.settings.premium === true
  const avatar = AASHNA_LOOKS.includes(parsed.settings.avatar) ? parsed.settings.avatar : 'braid'
  // A language this version does not know becomes Hindi; one her plan does not include, its free fallback.
  const elderLang = forPlan(isLang(parsed.settings.elderLang) ? parsed.settings.elderLang : 'hi', premium)
  // A voice picked by hand before each picture came with its own is dropped.
  const { voice: _picked, ...settings } = parsed.settings as AppState['settings'] & { voice?: unknown }
  const out = { ...parsed, settings: { ...settings, premium, avatar, elderLang }, notices: Array.isArray(parsed.notices) ? parsed.notices : [] }
  // A phone saved before the band reported more than heart rate and steps: fill in today's readings.
  if (!out.wearable.metrics) out.wearable = { ...out.wearable, metrics: sampleMetrics(now, out.wearable.steps) }
  return out
}

function load(): AppState {
  const now = new Date()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === 1) {
        const up = upgrade(parsed, now)
        return up.seededDay === dayKey(now) ? up : seedDay(up, now)
      }
    }
  } catch {
    /* unreadable or blocked storage: start fresh */
  }
  return createSampleState(now)
}

let state: AppState = load()
const listeners = new Set<() => void>()
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('apne') : null

function emit() {
  for (const l of listeners) l()
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: the session still works in memory */
  }
}

// Another tab may still run an older version of the app, without the newer parts of the state: fill them in, as for
// a saved state, or the page would break on them.
channel?.addEventListener('message', (e: MessageEvent<AppState>) => {
  try {
    state = upgrade(e.data)
    emit()
  } catch (err) {
    console.warn('[store] ignored a message from another tab:', (err as Error).message)
  }
})

export function getState(): AppState {
  return state
}

/** Who changed the state: this phone, or the family's other phone (through sync). */
export type Origin = 'local' | 'remote'
const changeListeners = new Set<(prev: AppState, next: AppState, origin: Origin) => void>()

/** For sync: hears every change, and where it came from. */
export function onStateChange(l: (prev: AppState, next: AppState, origin: Origin) => void): () => void {
  changeListeners.add(l)
  return () => changeListeners.delete(l)
}

export function setState(fn: (s: AppState) => AppState, origin: Origin = 'local') {
  const prev = state
  state = fn(state)
  if (state === prev) return
  persist()
  channel?.postMessage(state)
  emit()
  for (const l of changeListeners) l(prev, state, origin)
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState)
}

/* ---------------------------------------------------------------- actions */

function withEvent(s: AppState, e: ActivityEvent): AppState {
  return { ...s, events: [e, ...s.events].slice(0, 200) }
}

export const actions = {
  markDoseTaken(medId: string, time: string, by: 'elder' | 'family' = 'elder') {
    setState((s) => {
      const now = Date.now()
      const key = doseKey(dayKey(new Date(now)), medId, time)
      if (s.doseLogs[key]) return s
      const med = s.medicines.find((m) => m.id === medId)
      const next = { ...s, doseLogs: { ...s.doseLogs, [key]: { status: 'taken' as const, at: now, by } } }
      return withEvent(next, { id: uid(), at: now, kind: 'dose_taken', medName: med?.name ?? medId, time, by })
    })
  },

  raiseAlert(kind: AlertKind) {
    setState((s) => {
      const now = Date.now()
      const alerts = [{ id: uid(), kind, at: now, status: 'active' as const }, ...s.alerts]
      return withEvent({ ...s, alerts, fallCheck: null }, { id: uid(), at: now, kind: 'alert', alertKind: kind })
    })
  },

  acknowledgeAlert(id: string, by: string) {
    setState((s) => {
      const now = Date.now()
      const alerts = s.alerts.map((a) => (a.id === id && a.status === 'active' ? { ...a, status: 'acknowledged' as const, ackBy: by, ackAt: now } : a))
      return withEvent({ ...s, alerts }, { id: uid(), at: now, kind: 'alert_ack', by })
    })
  },

  resolveAlert(id: string) {
    setState((s) => {
      const now = Date.now()
      const alerts = s.alerts.map((a) => (a.id === id ? { ...a, status: 'resolved' as const, resolvedAt: now } : a))
      return withEvent({ ...s, alerts }, { id: uid(), at: now, kind: 'alert_resolved' })
    })
  },

  /** The wristband (or the simulator) thinks she fell: Aashna asks before anyone is alarmed. */
  startFallCheck(seconds = 30) {
    setState((s) => (s.fallCheck || s.alerts.some((a) => a.status === 'active') ? s : { ...s, fallCheck: { id: uid(), startedAt: Date.now(), seconds } }))
  },

  fallCheckOk() {
    setState((s) => (s.fallCheck ? withEvent({ ...s, fallCheck: null }, { id: uid(), at: Date.now(), kind: 'fall_ok' }) : s))
  },

  fallCheckEscalate() {
    if (getState().fallCheck) actions.raiseAlert('fall')
  },

  /** A picture brings its own voice with it (LOOK_VOICE). */
  setAvatar(avatar: AashnaLook) {
    setState((s) => ({ ...s, settings: { ...s.settings, avatar } }))
  },

  /** A Premium-only language (api/_lib/languages.ts) is not taken on the free plan. */
  setElderLang(lang: Lang) {
    setState((s) => (onPlan(lang, s.settings.premium) ? { ...s, settings: { ...s.settings, elderLang: lang } } : s))
  },

  /** Free speaks in the phone's own voice; Premium in the character's own Sarvam voice. When Premium ends, a
      Premium-only language becomes the free language most of its speakers also know (Gujarati → Hindi). */
  setPremium(premium: boolean) {
    setState((s) => ({ ...s, settings: { ...s.settings, premium, elderLang: forPlan(s.settings.elderLang, premium) } }))
  },

  setTextScale(textScale: 1 | 1.15) {
    setState((s) => ({ ...s, settings: { ...s.settings, textScale } }))
  },

  setSharing(key: keyof Sharing, value: boolean) {
    setState((s) => ({ ...s, sharing: { ...s.sharing, [key]: value } }))
  },

  /** New readings from the wristband. Readings that need attention raise a notice (see wearable/health.ts). */
  updateWearable(patch: Partial<WearableState>) {
    setState((s) => {
      const wearable = { ...s.wearable, ...patch }
      let next: AppState = { ...s, wearable }
      if (patch.connected !== undefined && patch.connected !== s.wearable.connected) {
        next = withEvent(next, { id: uid(), at: Date.now(), kind: 'wristband', connected: patch.connected })
      }
      if (patch.metrics && wearable.connected) {
        const now = Date.now()
        for (const n of newNotices(wearable.metrics, next.notices, now)) {
          next = withEvent({ ...next, notices: [{ id: uid(), at: now, ...n }, ...next.notices].slice(0, 50) }, { id: uid(), at: now, kind: 'health', notice: n.kind, value: n.value })
        }
      }
      return next
    })
  },

  /** Her answer to a notice on her phone. */
  answerNotice(id: string, her: 'ok' | 'call') {
    setState((s) => ({ ...s, notices: s.notices.map((n) => (n.id === id && !n.her ? { ...n, her } : n)) }))
  },

  /** A family member has seen a notice. */
  seeNotice(id: string, by: string) {
    setState((s) => ({ ...s, notices: s.notices.map((n) => (n.id === id && !n.seenBy ? { ...n, seenBy: by, seenAt: Date.now() } : n)) }))
  },

  /** A doctor's visit she recorded: it reaches the family at once (if she shares her visits). */
  addConsultation(c: Consultation) {
    setState((s) => withEvent({ ...s, consultations: [c, ...s.consultations] }, { id: uid(), at: c.at + c.durationS * 1000, kind: 'consultation', doctor: c.doctor.name }))
  },

  /** The notes of a visit, written again after they failed the first time. */
  replaceConsultation(c: Consultation) {
    setState((s) => ({ ...s, consultations: s.consultations.map((x) => (x.id === c.id ? c : x)) }))
  },

  /** Family approves a medicine the doctor prescribed: it becomes one of Amma's reminders. */
  addReminderFromConsultation(consultationId: string, medIndex: number) {
    setState((s) => {
      const c = s.consultations.find((x) => x.id === consultationId)
      const sm = c?.summary.medicines[medIndex]
      if (!c || !sm || sm.reminderId || !sm.schedule?.length) return s
      const id = uid()
      const medicines = [
        ...s.medicines,
        {
          id,
          name: sm.name,
          dose: sm.doseLocal ?? { en: sm.dose },
          purpose: sm.purpose ?? { en: `from ${c.doctor.name}` },
          schedule: sm.schedule,
          color: '#c9761a',
          source: 'consultation' as const,
        },
      ]
      const consultations = s.consultations.map((x) =>
        x.id !== consultationId
          ? x
          : { ...x, summary: { ...x.summary, medicines: x.summary.medicines.map((m, i) => (i === medIndex ? { ...m, reminderId: id, verify: false } : m)) } },
      )
      return withEvent({ ...s, medicines, consultations }, { id: uid(), at: Date.now(), kind: 'reminder_added', medName: sm.name })
    })
  },

  /** One exchange with Aashna. Exchanges a few minutes apart count as one conversation in the family's timeline. */
  logChat() {
    setState((s) => {
      const now = Date.now()
      const last = s.events.find((e) => e.kind === 'chat')
      if (last?.kind === 'chat' && now - (last.at + last.minutes * 60_000) < 5 * 60_000) {
        const minutes = Math.max(1, Math.ceil((now - last.at) / 60_000))
        return { ...s, events: s.events.map((e) => (e === last ? { ...last, minutes } : e)) }
      }
      return withEvent(s, { id: uid(), at: now, kind: 'chat', minutes: 1 })
    })
  },

  resetDemo() {
    clearVisitAudio().catch(() => {}) // the recorded visits go with the visits themselves
    setState(() => createSampleState(new Date()))
  },
}
