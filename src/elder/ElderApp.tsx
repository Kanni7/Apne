import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LANGUAGES } from '../../api/_lib/languages'
import { useT } from '../i18n'
import { useNow, useScreenAwake, useVisible } from '../shared/hooks'
import { dosesForDay, openAlert } from '../state/selectors'
import { playClipCue } from '../clip/sounds'
import { clipAction } from '../wearable/clipActions'
import { onClipPress } from '../wearable/clipBus'
import { actions, useAppState } from '../state/store'
import { manOf, type Contact } from '../state/types'
import { audioContext } from '../voice/audio'
import { unlockPhoneVoice } from '../voice/phoneTts'
import { learnNames } from '../voice/sayEnglish'
import { useConversation } from '../voice/useConversation'
import { listenForName, type WakeListener } from '../voice/wake'
import { useWake } from '../voice/wakeStore'
import { ringing, useAlarmState } from './alarm'
import { DoseAlarm } from './DoseAlarm'
import { HealthNoticeOverlay } from './HealthNotice'
import { unansweredNotices } from '../wearable/health'
import { Home } from './Home'
import { AlertActive, CallingOverlay, FallCheckOverlay, SosCountdown } from './overlays'
import { useDoctorVisit } from '../doctor/useDoctorVisit'
import { DoctorScreen } from './DoctorScreen'
import { FamilyScreen, GamesScreen, MedicinesScreen, SettingsScreen } from './screens'
import './elder.css'

export type ElderRoute = 'home' | 'medicines' | 'family' | 'doctor' | 'games' | 'settings'

/** Hands-free on Home: off, listening for "Hi Aashna", or waiting for a first touch (browsers allow sound only after
    one), or the microphone is not allowed. */
export type HandsFree = 'off' | 'listening' | 'touch' | 'blocked'

/** The parent's phone: one calm home screen with Aashna, four big doors, and Help always in reach. */
export function ElderApp({ onSwitchToFamily }: { onSwitchToFamily?: () => void }) {
  const state = useAppState()
  const lang = state.settings.elderLang
  const t = useT(lang, !!manOf(state.settings.avatar), state.settings.avatar)
  const now = useNow(15_000)
  const [route, setRoute] = useState<ElderRoute>('home')
  const [sosAt, setSosAt] = useState<number | null>(null)
  const [calling, setCalling] = useState<Contact | null>(null)
  const alert = openAlert(state.alerts)
  const back = () => setRoute('home')
  const props = { state, t, lang, back }

  // Free plan in Hindi or Tamil: learn how the phone voice should say her medicines' names before Aashna needs them.
  const names = [...state.medicines.map((m) => m.name), ...state.consultations.flatMap((c) => c.summary.medicines.map((m) => m.name))].join('|')
  const premium = state.settings.premium
  useEffect(() => {
    if (!premium) learnNames(names.split('|'), lang)
  }, [names, lang, premium])

  const call = (c: Contact) => {
    if (c.demo) setCalling(c)
    else window.location.href = `tel:${c.phone}`
  }

  // Doctor Mode: owned here so a visit keeps recording whatever else happens on screen.
  const visit = useDoctorVisit()
  const recording = visit.ui.phase === 'starting' || visit.ui.phase === 'recording' || visit.ui.phase === 'writing'
  useScreenAwake(recording)

  const convo = useConversation({
    onSos: () => setSosAt((at) => at ?? Date.now()),
    onOpen: setRoute,
    onCall: (id) => {
      const c = state.contacts.find((x) => x.id === id)
      if (c) call(c)
    },
    onDoctorMode: (on) => {
      setRoute('doctor')
      void (on ? visit.start() : visit.stop())
    },
  })
  // Aashna stops talking when she leaves Home, when a call starts, or when the wristband asks about a fall.
  const { cancel } = convo
  const interrupted = route !== 'home' || calling !== null || state.fallCheck !== null || alert !== undefined
  useEffect(() => {
    if (interrupted) cancel()
  }, [interrupted]) // cancel only touches refs and state setters, so the latest one is always fine

  // Hands-free: listen for "Hi Aashna" while the app is on screen and Aashna is free. Not in Settings, where her
  // voice samples are recorded, and not during a call or an alarm.
  const wake = useWake(state.settings.avatar)
  const visible = useVisible()
  const handsFree = wake.on && wake.model !== null
  const [touched, setTouched] = useState(() => navigator.userActivation?.hasBeenActive ?? true)
  const [micBlocked, setMicBlocked] = useState(false)
  const canListen =
    handsFree && visible && route !== 'settings' && !recording && !calling && sosAt === null && !state.fallCheck && !alert && convo.talk.phase === 'idle'
  useScreenAwake(handsFree && visible)
  const answer = useRef(convo.answer)
  useEffect(() => {
    answer.current = convo.answer
  })
  useEffect(() => {
    if (touched) return
    // The first touch anywhere unlocks sound, so Aashna can answer a call she did not get by touch.
    const first = () => {
      audioContext()
      unlockPhoneVoice()
      setTouched(true)
    }
    window.addEventListener('pointerdown', first, { capture: true, once: true })
    return () => window.removeEventListener('pointerdown', first, { capture: true })
  }, [touched])
  const { level } = convo
  useEffect(() => {
    if (!canListen || !wake.model) return
    let listener: WakeListener | null = null
    let gone = false
    listenForName(wake.model, {
      onCall: (call) => {
        if (gone) return call.cancel()
        setRoute('home')
        answer.current(call)
      },
      onLevel: (l) => (level.current = l),
    }).then(
      (l) => {
        setMicBlocked(false)
        if (gone) l.stop()
        else listener = l
      },
      (e) => {
        console.warn('[aashna] cannot listen for her name:', (e as Error).message)
        setMicBlocked(true)
      },
    )
    return () => {
      gone = true
      listener?.stop()
    }
  }, [canListen, wake.model, level])
  // Medicine reminders ring over any screen, but never over an alarm, a call, a doctor's visit being recorded, or
  // Aashna in the middle of a conversation: they wait until that is over.
  const alarmState = useAlarmState()
  const ringingNow = ringing(dosesForDay(state, now), alarmState, now.getTime())
  const showReminder =
    ringingNow.length > 0 && !alert && !state.fallCheck && sosAt === null && !calling && !recording && convo.talk.phase === 'idle'

  // A wristband notice: shown like a reminder (waits for the same things), before any medicine reminder.
  const notice = unansweredNotices(state.notices, now.getTime())[0]
  const quiet = !alert && !state.fallCheck && sosAt === null && !calling && !recording && convo.talk.phase === 'idle'

  const acknowledged = alert?.status === 'acknowledged' ? alert.id : null
  const lastAcknowledged = useRef(acknowledged)
  useEffect(() => {
    if (acknowledged && acknowledged !== lastAcknowledged.current && state.wearable.connected) {
      playClipCue('acknowledged')
    }
    lastAcknowledged.current = acknowledged
  }, [acknowledged, state.wearable.connected])

  const activeAlert = alert?.status === 'active' ? alert.id : null
  const lastActiveAlert = useRef(activeAlert)
  useEffect(() => {
    if (activeAlert && activeAlert !== lastActiveAlert.current && state.wearable.connected) {
      playClipCue('sos')
    }
    lastActiveAlert.current = activeAlert
  }, [activeAlert, state.wearable.connected])

  const fallId = state.fallCheck?.id ?? null
  const lastFall = useRef(fallId)
  useEffect(() => {
    if (fallId && fallId !== lastFall.current && state.wearable.connected) {
      playClipCue('fall')
    }
    lastFall.current = fallId
  }, [fallId, state.wearable.connected])

  const lowBattery = state.wearable.connected && state.wearable.battery < 20
  const lastLowBattery = useRef(lowBattery)
  useEffect(() => {
    if (lowBattery && !lastLowBattery.current) playClipCue('lowBattery')
    lastLowBattery.current = lowBattery
  }, [lowBattery])

  const clipConnected = state.wearable.connected
  const lastConnected = useRef(clipConnected)
  useEffect(() => {
    if (clipConnected !== lastConnected.current) {
      playClipCue(clipConnected ? 'connected' : 'disconnected')
    }
    lastConnected.current = clipConnected
  }, [clipConnected])

  const reminderVisible = showReminder && !(quiet && notice)
  useEffect(() => onClipPress(button => {
    const action = clipAction(button, {
      sosAt, alert: !!alert, fallCheck: !!state.fallCheck,
      canTalk: !calling && !recording && !notice && !reminderVisible,
    })
    if (action === 'countdown') {
      playClipCue('help')
      cancel()
      setSosAt(at => at ?? Date.now())
    } else if (action === 'cancel') {
      playClipCue('cancel')
      setSosAt(null)
    } else if (action === 'okay') {
      playClipCue('confirm')
      actions.fallCheckOk()
    }
    else if (action === 'talk') {
      playClipCue(convo.talk.phase === 'listening' ? 'confirm' : 'talk')
      setRoute('home')
      convo.press()
    }
  }))

  const handsFreeState: HandsFree = !handsFree ? 'off' : micBlocked ? 'blocked' : touched ? 'listening' : 'touch'

  let screen
  switch (route) {
    case 'medicines':
      screen = <MedicinesScreen {...props} now={now} />
      break
    case 'family':
      screen = <FamilyScreen {...props} onCall={call} />
      break
    case 'doctor':
      screen = <DoctorScreen {...props} visit={visit} />
      break
    case 'games':
      screen = <GamesScreen {...props} />
      break
    case 'settings':
      screen = <SettingsScreen {...props} onSwitchToFamily={onSwitchToFamily} />
      break
    default:
      screen = (
        <Home state={state} t={t} lang={lang} now={now} go={setRoute} onSos={() => setSosAt(Date.now())} talk={convo.talk} level={convo.level} onTalk={convo.press} handsFree={handsFreeState} />
      )
  }

  return (
    <div className="app-root elder" lang={lang} dir={LANGUAGES[lang].rtl ? 'rtl' : 'ltr'} style={{ '--s': state.settings.textScale } as CSSProperties}>
      <div key={route} className="route">
        {screen}
      </div>
      {quiet && notice && <HealthNoticeOverlay notice={notice} state={state} t={t} lang={lang} onCall={call} />}
      {reminderVisible && <DoseAlarm doses={ringingNow} t={t} lang={lang} />}
      {calling && <CallingOverlay contact={calling} t={t} lang={lang} onEnd={() => setCalling(null)} />}
      {sosAt !== null && !alert && <SosCountdown startedAt={sosAt} t={t} onClose={() => setSosAt(null)} />}
      {state.fallCheck && !alert && <FallCheckOverlay key={state.fallCheck.id} check={state.fallCheck} state={state} t={t} lang={lang} />}
      {alert && <AlertActive alert={alert} t={t} />}
    </div>
  )
}
