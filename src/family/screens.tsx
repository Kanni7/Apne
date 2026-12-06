import {
  BatteryMedium,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Footprints,
  HeartPulse,
  Pill,
  RotateCcw,
  Siren,
  Stethoscope,
  TriangleExclamationPoint,
} from 'lucide-react'
import { useState } from 'react'
import { Aashna } from '../shared/Aashna'
import { Avatar } from '../shared/bits'
import { dosesForDay, wellbeing } from '../state/selectors'
import { actions } from '../state/store'
import { ago, clockLabel, longDate, shortDate } from '../state/time'
import type { AppState, Consultation, SummaryMedicine } from '../state/types'
import { eventView, Private, timeLabel, visibleEvent } from './shared'

interface P {
  state: AppState
  now: Date
}

/* ------------------------------------------------------------------ today */

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const w = 120
  const h = 34
  const min = Math.min(...values) - 2
  const max = Math.max(...values) + 2
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min)) * h}`).join(' ')
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--terracotta)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function TodayScreen({ state, now, openVisit }: P & { openVisit: (id: string) => void }) {
  const her = state.profile.elder.familyCallsHer
  const wb = wellbeing(state, now)
  const doses = dosesForDay(state, now)
  const taken = doses.filter((d) => d.status === 'taken').length
  const next = doses.find((d) => d.status === 'upcoming' || d.status === 'due')
  const missedCount = doses.filter((d) => d.status === 'missed').length
  const nextText = next ? `Next: ${next.med.name}, ${clockLabel(next.slot.time, 'en')}` : 'No more doses today'
  const medsFoot = missedCount ? `${missedCount} missed · ${nextText}` : next ? nextText : 'All doses done for today'
  const midnight = new Date(now)
  midnight.setHours(0, 0, 0, 0)
  const today = state.events.filter((e) => e.at >= midnight.getTime() && visibleEvent(e, state))
  const latest = state.consultations[0]
  const w = state.wearable

  let title: string
  let detail: string
  if (wb.level === 'alert') {
    title = `${her} needs you now`
    detail = wb.alert.kind === 'sos' ? `She pressed Help at ${timeLabel(wb.alert.at)}.` : `Possible fall at ${timeLabel(wb.alert.at)}.`
  } else if (wb.level === 'attention') {
    title = `${her} may need a nudge`
    const bits = wb.missed.map((d) => `${d.med.name} (${clockLabel(d.slot.time, 'en')}) not taken yet`)
    if (wb.wristbandOff) bits.push('wristband is not connected')
    detail = bits.join(' · ')
  } else {
    title = `${her} is doing well today`
    detail = state.sharing.medicines ? `Medicines on track · ${taken} of ${doses.length} taken so far` : 'No alerts today'
  }

  return (
    <div className="f-scroll scroll screen-enter">
      <header className="f-top">
        <div>
          <p className="f-date">{longDate(now, 'en')}</p>
          <h1 className="f-hero-name">{her}</h1>
          <p className="f-hero-sub">
            {state.profile.elder.name.en} · {state.profile.elder.city}
          </p>
        </div>
        <Avatar name={state.profile.familyUser.name} color="#c4563a" size={44} />
      </header>

      <section className={`f-status ${wb.level}`}>
        <Aashna mood={wb.level === 'good' ? 'happy' : wb.level === 'alert' ? 'concerned' : 'idle'} size={68} label="" />
        <div>
          <h2 className="f-status-title">{title}</h2>
          <p className="f-status-detail">{detail}</p>
        </div>
      </section>

      <div className="f-grid">
        <section className="f-card">
          <h3 className="f-card-label">
            <Pill size={16} aria-hidden="true" /> Medicines
          </h3>
          {state.sharing.medicines ? (
            <>
              <p className="f-big">
                {taken}
                <span className="f-big-of">/{doses.length}</span>
              </p>
              <div className="dose-dots" aria-label={`${taken} of ${doses.length} doses taken`}>
                {doses.map((d) => (
                  <span key={d.key} className={`dd ${d.status}`} title={`${d.med.name} ${clockLabel(d.slot.time, 'en')}: ${d.status}`} />
                ))}
              </div>
              <p className="f-card-foot">{medsFoot}</p>
            </>
          ) : (
            <Private what="medicines" her={her} />
          )}
        </section>

        <section className="f-card">
          <h3 className="f-card-label">
            <HeartPulse size={16} aria-hidden="true" /> Wristband
          </h3>
          {state.sharing.wristband ? (
            w.connected ? (
              <>
                <p className="f-big">
                  {w.heartRate}
                  <span className="f-big-of"> bpm</span>
                </p>
                <Sparkline values={w.hrHistory} />
                <p className="f-card-foot f-row">
                  <span>
                    <Footprints size={14} aria-hidden="true" /> {w.steps.toLocaleString('en-IN')}
                  </span>
                  <span>
                    <BatteryMedium size={14} aria-hidden="true" /> {Math.round(w.battery)}%
                  </span>
                </p>
              </>
            ) : (
              <p className="f-muted">Not connected · last seen {ago(w.lastSync, now.getTime())}</p>
            )
          ) : (
            <Private what="wristband data" her={her} />
          )}
        </section>
      </div>

      <h2 className="f-section">Latest doctor visit</h2>
      {state.sharing.doctorVisits ? (
        latest ? (
          <button type="button" className="f-card f-visit-card" onClick={() => openVisit(latest.id)}>
            <span className="f-visit-icon">
              <Stethoscope size={22} aria-hidden="true" />
            </span>
            <span className="f-visit-body">
              <span className="f-visit-title">
                {latest.doctor.name} · {ago(latest.at, now.getTime())}
              </span>
              <span className="f-visit-text">{latest.summary.simple}</span>
              {latest.summary.medicines.some((m) => m.change === 'new' && !m.reminderId) && <span className="f-chip warn">New medicine to review</span>}
            </span>
            <ChevronRight size={20} aria-hidden="true" className="f-chev" />
          </button>
        ) : (
          <p className="f-muted">No visits recorded yet.</p>
        )
      ) : (
        <Private what="doctor visits" her={her} />
      )}

      <h2 className="f-section">Today</h2>
      <ol className="f-timeline">
        {today.length === 0 && <li className="f-muted">Nothing yet today.</li>}
        {today.map((e) => {
          const v = eventView(e, state)
          return (
            <li key={e.id} className={`f-ev ${v.tone}`}>
              <span className="f-ev-icon">
                <v.icon size={16} aria-hidden="true" />
              </span>
              <span className="f-ev-text">{v.text}</span>
              <span className="f-ev-time">{timeLabel(e.at)}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ------------------------------------------------------------------ visits */

export function VisitsScreen({ state, now, openVisit }: P & { openVisit: (id: string) => void }) {
  const her = state.profile.elder.familyCallsHer
  return (
    <div className="f-scroll scroll screen-enter">
      <header className="f-top">
        <h1 className="f-page-title">Doctor visits</h1>
      </header>
      <p className="f-lead">When {her} turns on Doctor mode, Aashna records the visit and writes a simple summary for both of you.</p>
      {!state.sharing.doctorVisits ? (
        <Private what="doctor visits" her={her} />
      ) : (
        state.consultations.map((c) => (
          <button key={c.id} type="button" className="f-card f-visit-card" onClick={() => openVisit(c.id)}>
            <span className="f-visit-icon">
              <Stethoscope size={22} aria-hidden="true" />
            </span>
            <span className="f-visit-body">
              <span className="f-visit-title">{c.doctor.name}</span>
              <span className="f-visit-meta">
                {shortDate(c.at)} · {Math.round(c.durationS / 60)} min · {ago(c.at, now.getTime())}
              </span>
              <span className="f-visit-text">{c.summary.simple}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" className="f-chev" />
          </button>
        ))
      )}
    </div>
  )
}

const CHANGE_LABEL: Record<SummaryMedicine['change'], string> = { new: 'New', continue: 'Continue', changed: 'Dose changed', stop: 'Stop' }

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function VisitDetail({ state, consultation: c, back }: { state: AppState; consultation: Consultation; back: () => void }) {
  const [showTranscript, setShowTranscript] = useState(false)
  const her = state.profile.elder.familyCallsHer
  const s = c.summary
  return (
    <div className="f-scroll scroll screen-enter">
      <button type="button" className="f-back" onClick={back}>
        <ChevronLeft size={20} aria-hidden="true" /> Visits
      </button>
      <header className="f-visit-head">
        <h1 className="f-page-title">{c.doctor.name}</h1>
        <p className="f-visit-meta">
          {c.doctor.speciality} · {shortDate(c.at)} · {Math.round(c.durationS / 60)} min · spoken in {c.spokenLanguages.join(' + ')}
        </p>
      </header>

      <p className="f-muted f-check-note">Made from the recording. Check the medicines against the doctor's prescription.</p>

      <section className="f-card f-simple">
        <h2 className="f-card-label">In simple words</h2>
        <p>{s.simple}</p>
      </section>

      <h2 className="f-section">Medicines</h2>
      <div className="f-meds">
        {s.medicines.map((m, i) => (
          <article key={m.name} className="f-card f-med">
            <div className="f-med-top">
              <span className="f-med-name">{m.name}</span>
              <span className={`f-chip ${m.change}`}>{CHANGE_LABEL[m.change]}</span>
            </div>
            <p className="f-med-when">
              {m.dose} · {m.when}
            </p>
            {m.quote && <p className="f-quote">“{m.quote}”</p>}
            {m.reminderId ? (
              <p className="f-med-ok">
                <Check size={16} aria-hidden="true" /> In {her}'s reminders
              </p>
            ) : (
              <>
                {m.verify && (
                  <p className="f-verify">
                    <TriangleExclamationPoint size={16} aria-hidden="true" /> Check this against the prescription
                  </p>
                )}
                {m.schedule?.length ? (
                  <button type="button" className="f-btn" onClick={() => actions.addReminderFromConsultation(c.id, i)}>
                    <Pill size={16} aria-hidden="true" /> Checked — add to {her}'s reminders
                  </button>
                ) : null}
              </>
            )}
          </article>
        ))}
      </div>

      <h2 className="f-section">What to do</h2>
      <ul className="f-list">
        {s.instructions.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      {s.followUp && (
        <section className="f-card f-follow">
          <CalendarClock size={22} aria-hidden="true" />
          <div>
            <p className="f-follow-when">Follow-up · {s.followUp.when}</p>
            <p className="f-muted">{s.followUp.note}</p>
          </div>
        </section>
      )}

      {s.warningSigns.length > 0 && (
        <section className="f-card f-warn">
          <h2 className="f-card-label">
            <Siren size={16} aria-hidden="true" /> Go to hospital at once if
          </h2>
          <ul className="f-list">
            {s.warningSigns.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      )}

      <button type="button" className="f-transcript-toggle" onClick={() => setShowTranscript((v) => !v)} aria-expanded={showTranscript}>
        Full transcript ({c.transcript.length} lines)
        <ChevronDown size={18} aria-hidden="true" style={{ transform: showTranscript ? 'rotate(180deg)' : undefined }} />
      </button>
      {showTranscript && (
        <ol className="f-transcript" lang="hi">
          {c.transcript.map((seg) => (
            <li key={seg.t} className={seg.speaker}>
              <span className="f-ts-who">
                {seg.speaker === 'doctor' ? 'Doctor' : her} · {mmss(seg.t)}
              </span>
              <span>{seg.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ alerts */

export function AlertsScreen({ state, now }: P) {
  const her = state.profile.elder.familyCallsHer
  return (
    <div className="f-scroll scroll screen-enter">
      <header className="f-top">
        <h1 className="f-page-title">Alerts</h1>
      </header>
      <p className="f-lead">Emergency alerts always reach you, whatever {her} keeps private.</p>
      {state.alerts.length === 0 && <p className="f-muted">No alerts so far.</p>}
      {state.alerts.map((a) => (
        <article key={a.id} className={`f-card f-alert-row ${a.status}`}>
          <span className="f-alert-icon">
            <Siren size={20} aria-hidden="true" />
          </span>
          <div className="f-alert-body">
            <p className="f-alert-title">{a.kind === 'sos' ? `${her} pressed Help` : 'Possible fall'}</p>
            <p className="f-visit-meta">
              {shortDate(a.at)}, {timeLabel(a.at)} · {ago(a.at, now.getTime())}
            </p>
            {a.ackBy && a.ackAt && (
              <p className="f-muted">
                {a.ackBy} responded in {Math.max(1, Math.round((a.ackAt - a.at) / 60000))} min
              </p>
            )}
          </div>
          <span className={`f-chip ${a.status === 'resolved' ? 'continue' : 'stop'}`}>{a.status === 'resolved' ? 'Closed' : a.status === 'acknowledged' ? 'Handling' : 'Active'}</span>
        </article>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ settings */

export function FamilySettings({ state, onSwitchToElder }: { state: AppState; onSwitchToElder?: () => void }) {
  const her = state.profile.elder.familyCallsHer
  const s = state.sharing
  const rows: [string, boolean][] = [
    ['Emergency alerts', true],
    ['Medicines', s.medicines],
    ['Doctor visits', s.doctorVisits],
    ['Wristband health', s.wristband],
    ['Chats with Aashna', s.chats],
  ]
  return (
    <div className="f-scroll scroll screen-enter">
      <header className="f-top">
        <h1 className="f-page-title">Settings</h1>
      </header>
      <h2 className="f-section">What {her} shares with you</h2>
      <div className="f-card f-share">
        {rows.map(([label, on]) => (
          <div key={label} className="f-share-row">
            <span>{label}</span>
            <span className={`f-chip ${on ? 'continue' : 'muted'}`}>{on ? 'Shared' : 'Private'}</span>
          </div>
        ))}
        <p className="f-muted f-share-note">Only {her} can change this, from her own phone.</p>
      </div>

      <h2 className="f-section">Plan</h2>
      <div className="f-card f-share">
        <div className="f-share-row">
          <span>{state.settings.premium ? 'Premium' : 'Free'}</span>
          <span className="f-muted">{state.settings.premium ? 'Sarvam voice and speech recognition' : "Phone's own voice"}</span>
        </div>
        <button type="button" className="f-btn ghost" onClick={() => actions.setPremium(!state.settings.premium)}>
          {state.settings.premium ? 'Switch to Free' : 'Switch to Premium'}
        </button>
      </div>

      <h2 className="f-section">This phone</h2>
      <div className="f-card f-share">
        <div className="f-share-row">
          <span>You</span>
          <span>
            {state.profile.familyUser.name} ({state.profile.familyUser.relation}) · {state.profile.familyUser.city}
          </span>
        </div>
        <div className="f-share-row">
          <span>Paired with</span>
          <span>
            {her}'s phone · <code>{state.profile.pairCode}</code>
          </span>
        </div>
      </div>

      <button type="button" className="f-btn ghost" onClick={() => actions.resetDemo()}>
        <RotateCcw size={16} aria-hidden="true" /> Reset demo data
      </button>
      {onSwitchToElder && (
        <button type="button" className="f-btn ghost" onClick={onSwitchToElder}>
          Switch to {her}'s view
        </button>
      )}
    </div>
  )
}
