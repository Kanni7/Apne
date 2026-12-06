/* The family's shared state. For now it lives in this browser (localStorage) and is mirrored between tabs with a
   BroadcastChannel, so both phones on the demo stage, or two tabs, stay in sync. Phase 4 puts the same actions on
   top of Firebase so a parent's phone and a child's phone in different cities sync too. */
import { useSyncExternalStore } from 'react'
import { createSampleState, seedDay, uid } from './sample'
import { doseKey } from './selectors'
import { dayKey } from './time'
import { DEFAULT_VOICE, VOICE_IDS } from '../../api/_lib/contract'
import type { AashnaVoice, ActivityEvent, AlertKind, AppState, Lang, Sharing, WearableState } from './types'

const STORAGE_KEY = 'apne:v1'

function load(): AppState {
  const now = new Date()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === 1) {
        // Settings added after a phone first saved its state get their defaults.
        const premium = parsed.settings.premium === true
        const voice = premium && VOICE_IDS.includes(parsed.settings.voice as never) ? parsed.settings.voice : premium ? DEFAULT_VOICE : 'phone'
        parsed.settings = { ...parsed.settings, premium, voice }
        return parsed.seededDay === dayKey(now) ? parsed : seedDay(parsed, now)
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

channel?.addEventListener('message', (e: MessageEvent<AppState>) => {
  state = e.data
  emit()
})

export function getState(): AppState {
  return state
}

export function setState(fn: (s: AppState) => AppState) {
  state = fn(state)
  persist()
  channel?.postMessage(state)
  emit()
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

  setElderLang(lang: Lang) {
    setState((s) => ({ ...s, settings: { ...s.settings, elderLang: lang } }))
  },

  /** Free speaks only in the phone's voice; Premium only in a Sarvam voice. */
  setVoice(voice: AashnaVoice) {
    setState((s) => ((voice === 'phone') === s.settings.premium ? s : { ...s, settings: { ...s.settings, voice } }))
  },

  /** Free or Premium. Premium starts with Roopa's voice. */
  setPremium(premium: boolean) {
    setState((s) => {
      const voice: AashnaVoice = premium ? (s.settings.voice === 'phone' ? DEFAULT_VOICE : s.settings.voice) : 'phone'
      return { ...s, settings: { ...s.settings, premium, voice } }
    })
  },

  setTextScale(textScale: 1 | 1.15) {
    setState((s) => ({ ...s, settings: { ...s.settings, textScale } }))
  },

  setSharing(key: keyof Sharing, value: boolean) {
    setState((s) => ({ ...s, sharing: { ...s.sharing, [key]: value } }))
  },

  updateWearable(patch: Partial<WearableState>) {
    setState((s) => {
      const wearable = { ...s.wearable, ...patch }
      if (patch.connected !== undefined && patch.connected !== s.wearable.connected) {
        return withEvent({ ...s, wearable }, { id: uid(), at: Date.now(), kind: 'wristband', connected: patch.connected })
      }
      return { ...s, wearable }
    })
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
    setState(() => createSampleState(new Date()))
  },
}
