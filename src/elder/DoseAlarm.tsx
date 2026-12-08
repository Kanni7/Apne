/* The medicine reminder: full screen, big words, a chime, and Aashna saying what to take and how. One big "I took it"
   (or one per medicine when several are due together), and "Remind me in 10 minutes". */
import { BellRing, Check, Pill } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { loc, type StringKey, type T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import type { Dose } from '../state/selectors'
import { actions } from '../state/store'
import { clockLabel } from '../state/time'
import { LANGUAGES } from '../../api/_lib/languages'
import type { Lang } from '../state/types'
import { chime } from '../voice/chime'
import type { Playback } from '../voice/player'
import { voiceOut } from '../voice/useConversation'
import { playClipCue } from '../clip/sounds'
import { onClipPress } from '../wearable/clipBus'
import { alarmActions, MAX_SAYS, REPEAT_MS } from './alarm'

/** What Aashna says for one dose: "It's time for your Telma 40. 1 tablet, after breakfast." */
export function doseLine(d: Dose, t: T, lang: Lang): string {
  const stop = LANGUAGES[lang].stop
  return `${t('medDue', { name: d.med.name })} ${loc(d.med.dose, lang)}, ${t(`food_${d.slot.food}` as StringKey)}${stop}`
}

export function DoseAlarm({ doses, t, lang }: { doses: Dose[]; t: T; lang: Lang }) {
  const level = useRef(0)
  const keys = doses.map((d) => d.key).join(',')
  const lines = useRef('')
  lines.current = doses.map((d) => doseLine(d, t, lang)).join(' ')

  // Chime, then say it; again every few minutes while it stays on screen.
  useEffect(() => {
    let gone = false
    let pb: Playback | null = null
    let said = 0
    const ring = async () => {
      if (gone || said >= MAX_SAYS) return
      said++
      await chime()
      if (gone) return
      try {
        pb = await voiceOut(lines.current, lang, (l) => (level.current = l))
        if (gone) return pb?.stop()
        await pb?.done
      } catch (e) {
        console.warn('[reminder] could not speak:', (e as Error).message)
      }
    }
    void ring()
    const id = window.setInterval(() => void ring(), REPEAT_MS)
    return () => {
      gone = true
      clearInterval(id)
      pb?.stop()
    }
  }, [keys, lang])

  const took = (list: Dose[]) => {
    for (const d of list) actions.markDoseTaken(d.med.id, d.slot.time)
    alarmActions.forget(list.map((d) => d.key))
    // Said after the reminder has gone, so nothing cuts it short.
    if (list.length === doses.length) void voiceOut(t('alarmDone'), lang, () => {}).catch(() => {})
  }
  // Mirror the primary confirmation on the visible reminder, including a grouped reminder.
  useEffect(() => onClipPress(button => {
    if (button === 'yes') {
      playClipCue('confirm')
      took(doses)
    }
  }))
  const many = doses.length > 1

  return (
    <div className="overlay dose-overlay" role="alertdialog" aria-modal="true" aria-label={t(many ? 'alarmTitleMany' : 'alarmTitle')}>
      <div className="overlay-inner">
        <Aashna mood="speaking" size={118} level={level} label="" />
        <h2 className="ov-title dark dose-alarm-title">
          <BellRing size={30} strokeWidth={2.4} aria-hidden="true" />
          {t(many ? 'alarmTitleMany' : 'alarmTitle')}
        </h2>
        <div className="dose-alarm-list">
          {doses.map((d) => (
            <article key={d.key} className="dose-alarm">
              <span className="dose-pill" style={{ color: d.med.color, background: `color-mix(in srgb, ${d.med.color} 14%, #fffdf9)` }}>
                <Pill size={34} strokeWidth={2.3} aria-hidden="true" />
              </span>
              <div className="dose-alarm-info">
                <p className="dose-alarm-name">{d.med.name}</p>
                <p className="dose-alarm-how">
                  {loc(d.med.dose, lang)}, {t(`food_${d.slot.food}` as StringKey)}
                </p>
                <p className="dose-alarm-time">
                  {clockLabel(d.slot.time, lang)} · {loc(d.med.purpose, lang)}
                </p>
              </div>
              {many && (
                <button type="button" className="big-btn leaf dose-alarm-one" onClick={() => took([d])} aria-label={`${t('iTookIt')}: ${d.med.name}`}>
                  <Check size={26} strokeWidth={3} aria-hidden="true" />
                </button>
              )}
            </article>
          ))}
        </div>
        <button type="button" className="big-btn leaf wide tall" onClick={() => took(doses)} autoFocus>
          <Check size={28} strokeWidth={3} aria-hidden="true" />
          {t(many ? 'alarmTookAll' : 'iTookIt')}
        </button>
        <button type="button" className="big-btn white-ink wide" onClick={() => alarmActions.snooze(doses.map((d) => d.key))}>
          {t('alarmSnooze')}
        </button>
      </div>
    </div>
  )
}
