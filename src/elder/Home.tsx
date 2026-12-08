import { Bluetooth, BluetoothOff, Phone, Pill, Puzzle, Settings, Siren, Stethoscope } from 'lucide-react'
import type { RefObject } from 'react'
import { LANGUAGES } from '../../api/_lib/languages'
import { LANG_NAMES, loc, type T } from '../i18n'
import { Aashna, type AashnaMood } from '../shared/Aashna'
import { dosesForDay, headlineDose } from '../state/selectors'
import { longDate, sayTime } from '../state/time'
import type { AppState, Lang } from '../state/types'
import type { Talk } from '../voice/useConversation'
import type { ElderRoute, HandsFree } from './ElderApp'

function greetingKey(now: Date) {
  const h = now.getHours()
  return h >= 4 && h < 12 ? 'greetMorning' : h >= 12 && h < 17 ? 'greetAfternoon' : 'greetEvening'
}

export function Home({ state, t, lang, now, go, onSos, talk, level, onTalk, handsFree }: {
  state: AppState
  t: T
  lang: Lang
  now: Date
  go: (r: ElderRoute) => void
  onSos: () => void
  talk: Talk
  level: RefObject<number>
  onTalk: () => void
  handsFree: HandsFree
}) {
  const doses = dosesForDay(state, now)
  const head = headlineDose(doses)
  const left = doses.filter((d) => d.status !== 'taken').length
  const name = loc(state.profile.elder.addressAs, lang)

  let message: string
  let hint: string | null = null
  const { phase } = talk
  if (phase === 'listening') {
    message = t('listening')
    hint = t('tapToStop')
  } else if (talk.reply) message = talk.reply
  else if (phase === 'thinking') message = t('thinking')
  else if (talk.error) {
    message = t(talk.error)
    hint = t('tapToTalk')
  } else {
    if (head.kind === 'due') message = t('medDue', { name: head.dose.med.name })
    else if (head.kind === 'missed') message = t('medMissed', { name: head.dose.med.name, time: sayTime(head.dose.slot.time, lang) })
    else if (head.kind === 'next') message = t('medNext', { name: head.dose.med.name, time: sayTime(head.dose.slot.time, lang) })
    else if (head.kind === 'all_done') message = t('medAllDone')
    else message = t('tapToTalk')
    if (head.kind !== 'none') hint = t('tapToTalk')
  }
  if (phase === 'idle' && talk.reply) hint = t('tapToTalk')
  // Hands-free: tell her she can also call Aashna by name (or what stops it).
  if (phase === 'idle' && handsFree !== 'off') {
    if (handsFree === 'touch') hint = t('wakeTouch')
    else if (handsFree === 'blocked') hint = t('micBlocked')
    else if (hint === t('tapToTalk') || !hint) hint = t('tapOrCall')
  }
  // Aashna could not say her answer aloud: say why, so the silence is not a mystery.
  if (phase === 'idle' && talk.quiet) hint = t(talk.quiet, { lang: LANG_NAMES[lang].native })

  const mood: AashnaMood = phase !== 'idle' ? phase : talk.error ? 'concerned' : talk.reply ? 'idle' : head.kind === 'all_done' ? 'happy' : 'idle'
  const family = state.contacts.filter((c) => c.relation === 'daughter' || c.relation === 'son')
  const band = state.wearable.connected

  return (
    <div className="e-screen screen-enter">
      <div className="e-scroll scroll">
        <header className="home-head">
          <div className="home-meta">
            <span className="home-date">{longDate(now, lang)}</span>
            <span className={`band-chip${band ? '' : ' off'}`}>
              {band ? <Bluetooth size={16} strokeWidth={2.4} aria-hidden="true" /> : <BluetoothOff size={16} strokeWidth={2.4} aria-hidden="true" />}
              {band ? t('bandOn') : t('bandOff')}
            </span>
          </div>
          <div className="home-greet-row">
            <h1 className="home-greet">
              {t(greetingKey(now))}{LANGUAGES[lang].rtl ? '، ' : ', '}<span className="home-name">{name}</span>
            </h1>
            <button type="button" className="icon-btn" onClick={() => go('settings')} aria-label={t('settingsTitle')}>
              <Settings size={26} strokeWidth={2.2} />
            </button>
          </div>
        </header>

        <section className="aashna-zone" aria-live="polite">
          <Aashna mood={mood} size={156} level={level} onPress={onTalk} label={phase === 'listening' ? t('tapToStop') : t('tapToTalk')} />
          <div className={`bubble${phase !== 'idle' ? ' live' : ''}${talk.error ? ' trouble' : ''}`}>
            {talk.heard && (
              <p className="bubble-heard">
                <span className="bubble-heard-label">{t('youSaid')}:</span> “{talk.heard}”
              </p>
            )}
            <p className="bubble-text">{message}</p>
            {phase === 'thinking' && talk.heard && !talk.reply && <span className="bubble-dots" aria-hidden="true"><i /><i /><i /></span>}
            {hint && <p className="bubble-hint">{hint}</p>}
          </div>
        </section>

        <nav className="tiles" aria-label="Main">
          <button type="button" className="tile tile-med" onClick={() => go('medicines')}>
            <span className="tile-icon">
              <Pill size={30} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="tile-label">{t('tileMedicines')}</span>
            <span className="tile-sub">{left ? t('tileMedicinesLeft', { n: left }) : t('tileMedicinesDone')}</span>
          </button>
          <button type="button" className="tile tile-fam" onClick={() => go('family')}>
            <span className="tile-icon">
              <Phone size={28} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="tile-label">{t('tileFamily')}</span>
            <span className="tile-sub">{family.map((c) => loc(c.name, lang)).join(' · ')}</span>
          </button>
          <button type="button" className="tile tile-doc" onClick={() => go('doctor')}>
            <span className="tile-icon">
              <Stethoscope size={29} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="tile-label">{t('tileDoctor')}</span>
            <span className="tile-sub">{t('tileDoctorSub')}</span>
          </button>
          <button type="button" className="tile tile-game" onClick={() => go('games')}>
            <span className="tile-icon">
              <Puzzle size={29} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="tile-label">{t('tileGames')}</span>
            <span className="tile-sub">{t('tileGamesSub')}</span>
          </button>
        </nav>
      </div>

      <div className="sos-dock">
        <button type="button" className="sos-btn" onClick={onSos}>
          <Siren size={30} strokeWidth={2.4} aria-hidden="true" />
          <span className="sos-text">
            <span className="sos-label">{t('sos')}</span>
            <span className="sos-hint">{t('sosHint')}</span>
          </span>
        </button>
      </div>
    </div>
  )
}
