/* Doctor visit on the parent's phone: start, the visit being recorded (with what has been written down so far), the
   notes afterwards in her language, and her past visits. The recording itself lives in useDoctorVisit (ElderApp). */
import { ChevronRight, Send, ShieldCheck, Square, Stethoscope, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { loc, type StringKey, type T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import { clockLabel, shortDate } from '../state/time'
import type { AppState, Consultation, Lang } from '../state/types'
import type { DoctorVisit } from '../doctor/useDoctorVisit'
import { notesForHer } from '../doctor/useDoctorVisit'
import { scriptLang } from '../doctor/text'
import { Screen, ScreenHeader } from './ui'

interface Props {
  state: AppState
  t: T
  lang: Lang
  back: () => void
  visit: DoctorVisit
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="rec-time">{mmss(Math.max(0, Math.floor((now - since) / 1000)))}</span>
}

function Notes({ c, state, t, lang, visit, onDone }: { c: Consultation; state: AppState; t: T; lang: Lang; visit: DoctorVisit; onDone: () => void }) {
  const family = state.contacts.filter((x) => x.relation === 'daughter' || x.relation === 'son').map((x) => loc(x.name, lang))
  const text = notesForHer(c)
  return (
    <div className="e-body">
      <section className="notes">
        <p className="notes-head">
          <Stethoscope size={22} strokeWidth={2.4} aria-hidden="true" />
          {t('doctorDoneTitle')}
        </p>
        <p className="notes-meta">
          {c.doctor.name === 'Doctor' ? t('rel_doctor') : c.doctor.name} · {shortDate(c.at, lang)} · {t('minutes', { n: Math.max(1, Math.round(c.durationS / 60)) })}
        </p>
        <p className="notes-text" lang={scriptLang([text], lang)}>
          {text}
        </p>
        <button type="button" className="big-btn sky wide" onClick={() => visit.readAloud(c)}>
          <Volume2 size={24} strokeWidth={2.4} aria-hidden="true" />
          {t('doctorReadAgain')}
        </button>
      </section>

      {c.summary.medicines.length > 0 && (
        <>
          <h2 className="e-section">{t('doctorMeds')}</h2>
          {c.summary.medicines.map((m) => (
            <article key={m.name} className="notes-med">
              <div className="notes-med-top">
                <span className="notes-med-name">{m.name}</span>
                <span className={`notes-chip ${m.change}`}>{t(`change_${m.change}` as StringKey)}</span>
              </div>
              {m.change !== 'stop' && (
                <p className="notes-med-when">
                  {[m.doseLocal ? loc(m.doseLocal, lang) : m.dose, ...(m.schedule ?? []).map((s) => `${clockLabel(s.time, lang)}, ${t(`food_${s.food}` as StringKey)}`)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </article>
          ))}
          <p className="notes-small">{t('doctorCheckNote')}</p>
        </>
      )}

      <p className="notes-sent">
        {state.sharing.doctorVisits ? <Send size={20} strokeWidth={2.4} aria-hidden="true" /> : <ShieldCheck size={20} strokeWidth={2.4} aria-hidden="true" />}
        {state.sharing.doctorVisits ? t('doctorSentTo', { names: family.join(', ') }) : t('doctorKeptPrivate')}
      </p>
      <button type="button" className="big-btn leaf wide" onClick={onDone}>
        {t('doctorDone')}
      </button>
    </div>
  )
}

export function DoctorScreen({ state, t, lang, back, visit }: Props) {
  const { ui } = visit
  const [openId, setOpenId] = useState<string | null>(null)
  const busy = ui.phase === 'starting' || ui.phase === 'recording' || ui.phase === 'writing'
  const shown = state.consultations.find((c) => c.id === (ui.phase === 'done' ? ui.visitId : openId))

  if (shown) {
    const done = () => {
      visit.close()
      setOpenId(null)
    }
    return (
      <Screen>
        <ScreenHeader title={t('doctorTitle')} onBack={done} t={t} />
        <Notes c={shown} state={state} t={t} lang={lang} visit={visit} onDone={done} />
      </Screen>
    )
  }

  if (busy) {
    const last = ui.pieces.slice(-3)
    return (
      <Screen>
        {/* No way back while a visit is being recorded or written: only Stop. */}
        <header className="e-header">
          <h1 className="e-title">{t('doctorTitle')}</h1>
        </header>
        <div className="e-body">
          <section className={`doc-hero rec ${ui.phase}`} aria-live="polite">
            <Aashna mood={ui.phase === 'starting' ? 'speaking' : ui.phase === 'writing' ? 'thinking' : 'listening'} size={112} level={visit.level} label="" />
            {ui.phase === 'starting' && <p className="doc-intro">{t('doctorStarting')}</p>}
            {ui.phase === 'writing' && <p className="doc-intro">{t('doctorWriting')}</p>}
            {ui.phase === 'recording' && ui.startedAt && (
              <>
                <p className="rec-line">
                  <span className="rec-dot live" aria-hidden="true" />
                  {t('doctorRecording')} · <Elapsed since={ui.startedAt} />
                </p>
                <button type="button" className="big-btn alert wide tall" onClick={() => void visit.stop()}>
                  <Square size={22} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
                  {t('doctorStop')}
                </button>
                <p className="doc-say">{t('doctorSayOff')}</p>
              </>
            )}
          </section>
          {ui.trouble && <p className="notes-small warn">{t('doctorTrouble')}</p>}
          {last.length > 0 && (
            <>
              <h2 className="e-section">{t('doctorHeard')}</h2>
              <ol className="rec-heard" lang={scriptLang(last.map((p) => p.text), lang)}>
                {last.map((p) => (
                  <li key={p.t}>{p.text}</li>
                ))}
              </ol>
            </>
          )}
        </div>
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader title={t('doctorTitle')} onBack={back} t={t} />
      <div className="e-body">
        <section className="doc-hero">
          <Aashna mood={ui.error ? 'concerned' : 'idle'} size={112} label="" />
          <p className="doc-intro">{ui.error ? t(ui.error) : t('doctorIntro')}</p>
          <p className="doc-consent">
            <ShieldCheck size={22} strokeWidth={2.4} aria-hidden="true" />
            {t('doctorConsent')}
          </p>
          <button type="button" className="big-btn sky wide" onClick={() => void visit.start()}>
            <span className="rec-dot" aria-hidden="true" />
            {ui.error ? t('tryAgain') : t('doctorStart')}
          </button>
          <p className="doc-say">{t('doctorSay')}</p>
        </section>

        <h2 className="e-section">{t('doctorPast')}</h2>
        {state.consultations.map((c) => (
          <button type="button" key={c.id} className="visit" onClick={() => setOpenId(c.id)}>
            <span className="visit-icon">
              <Stethoscope size={26} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="visit-info">
              <span className="visit-name">{c.doctor.name === 'Doctor' ? t('rel_doctor') : c.doctor.name}</span>
              <span className="visit-meta">
                {shortDate(c.at, lang)} · {t('minutes', { n: Math.max(1, Math.round(c.durationS / 60)) })}
              </span>
            </span>
            <ChevronRight size={26} aria-hidden="true" className="visit-chev" />
          </button>
        ))}
      </div>
    </Screen>
  )
}
