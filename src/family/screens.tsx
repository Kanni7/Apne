import {
  Activity,
  ArrowUpRight,
  AudioLines,
  AudioWaveform,
  BatteryMedium,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Ear,
  Footprints,
  Heart,
  HeartPulse,
  Moon,
  Pill,
  Rotate3d,
  RotateCcw,
  Siren,
  Stethoscope,
  Thermometer,
  TriangleExclamationPoint,
  Wind,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { loadVisitAudio, saveVisitAudio } from '../doctor/audioStore'
import { fetchRecording, joinFamily, leaveFamily, syncConfigured, useSync } from '../sync/sync'
import { retryNotes } from '../doctor/notes'
import { scriptLang } from '../doctor/text'
import { Aashna } from '../shared/Aashna'
import { Avatar } from '../shared/bits'
import { dosesForDay, wellbeing } from '../state/selectors'
import { actions, getState } from '../state/store'
import { ago, clockLabel, longDate, shortDate } from '../state/time'
import type { AppState, Consultation, SummaryMedicine, WatchMetrics } from '../state/types'
import { eventView, noticeLabel, Private, timeLabel, visibleEvent } from './shared'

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

const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`)

function Meter({ name, now, goal, unit }: { name: string; now: number; goal: number; unit: string }) {
  const pct = Math.min(100, Math.round((now / goal) * 100))
  return (
    <li className="meter-row">
      <span className="meter-name">{name}</span>
      <span className="meter-fig">
        {now.toLocaleString('en-IN')}
        <span className="meter-goal">
          {' '}
          / {goal} {unit}
        </span>
      </span>
      <span className="meter" role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(now, goal)}>
        <i style={{ width: `${pct}%` }} />
      </span>
    </li>
  )
}

/** The band's other readings, in the order a worried child would look: oxygen and heart first, falls risk, then
    the rest. A reading outside its usual range gets a word, never just a colour. */
function readings(m: WatchMetrics) {
  const temp = `${m.wristTempDelta > 0 ? '+' : m.wristTempDelta < 0 ? '−' : '±'}${Math.abs(m.wristTempDelta).toFixed(1)} °C`
  return [
    { icon: Droplet, label: 'Blood oxygen', value: `${m.spo2}%`, flag: m.spo2 < 92 ? 'Low' : null },
    { icon: HeartPulse, label: 'Resting heart rate', value: `${m.restingHr} bpm`, flag: m.restingHr > 100 ? 'High' : m.restingHr < 45 ? 'Low' : null },
    { icon: Heart, label: 'Heart rhythm', value: m.rhythmRegular ? 'Regular' : 'Irregular', flag: m.rhythmRegular ? null : 'Check' },
    { icon: Footprints, label: 'Walking steadiness', value: m.steadiness === 'ok' ? 'OK' : m.steadiness === 'low' ? 'Low' : 'Very low', flag: m.steadiness === 'ok' ? null : 'Fall risk' },
    { icon: AudioWaveform, label: 'Heart rate variability', value: `${m.hrv} ms`, flag: null },
    { icon: Wind, label: 'Breathing in sleep', value: `${m.respiratoryRate} /min`, flag: m.respiratoryRate > 22 ? 'High' : null },
    { icon: Thermometer, label: 'Wrist temperature', value: `${temp} vs usual`, flag: Math.abs(m.wristTempDelta) >= 1 ? 'Unusual' : null },
    { icon: Ear, label: 'Sound around her', value: `${m.noiseDb} dB`, flag: m.noiseDb >= 80 ? 'Loud' : null },
  ]
}

function HealthSection({ state, her }: { state: AppState; her: string }) {
  if (!state.sharing.wristband) return null
  const m = state.wearable.metrics
  return (
    <>
      <h2 className="f-section">Health · Simulated clip + watch data</h2>
      <div className="f-stack">
        <section className="f-card">
          <h3 className="f-card-label">
            <Activity size={16} aria-hidden="true" /> Activity today
            <span className="f-card-aside">{m.distanceKm.toFixed(1)} km walked</span>
          </h3>
          <ul className="meters">
            <Meter name="Move" now={m.move.now} goal={m.move.goal} unit="kcal" />
            <Meter name="Exercise" now={m.exercise.now} goal={m.exercise.goal} unit="min" />
            <Meter name="Stand" now={m.stand.now} goal={m.stand.goal} unit="hours" />
          </ul>
        </section>

        <section className="f-card">
          <h3 className="f-card-label">
            <Moon size={16} aria-hidden="true" /> Sleep last night
          </h3>
          <p className="f-big">{hm(m.sleep.minutes)}</p>
          <p className="f-card-foot">
            {clockLabel(m.sleep.bedtime, 'en')} to {clockLabel(m.sleep.wake, 'en')} · deep {hm(m.sleep.deepMin)} · REM {hm(m.sleep.remMin)} · woke{' '}
            {m.sleep.awakenings === 1 ? 'once' : `${m.sleep.awakenings} times`}
          </p>
        </section>

        <section className="f-card">
          <h3 className="f-card-label">
            <HeartPulse size={16} aria-hidden="true" /> {her}'s readings
          </h3>
          <dl className="readings">
            {readings(m).map((r) => (
              <div key={r.label} className="reading">
                <dt>
                  <r.icon size={16} aria-hidden="true" /> {r.label}
                </dt>
                <dd>
                  {r.value}
                  {r.flag && <span className="f-chip warn">{r.flag}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <p className="f-card-foot">Walking steadiness and sound come from the clip at her waist; the rest from her own watch, paired with APNE.</p>
        </section>
      </div>
    </>
  )
}

/** Not yet connected to the parent's phone (only when two-phone sync is set up). */
function ConnectCard({ her, onConnect }: { her: string; onConnect: () => void }) {
  const sync = useSync()
  if (!syncConfigured || sync.linked) return null
  return (
    <button type="button" className="f-card f-connect" onClick={onConnect}>
      <span className="f-connect-title">Connect to {her}'s phone</span>
      <span className="f-muted">You are seeing sample data. Enter the family code from her phone to see her day, live.</span>
    </button>
  )
}

const PHASE_LABEL = { off: 'Off', connecting: 'Connecting…', live: 'Live', offline: 'Offline, will catch up', error: 'Not working' } as const

/** This phone and the parent's: the code to join, or the live connection. */
function Connection({ state, her }: { state: AppState; her: string }) {
  const sync = useSync()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!syncConfigured) {
    return (
      <div className="f-share-row">
        <span>Paired with</span>
        <span>
          {her}'s phone · <code>{state.profile.pairCode}</code>
        </span>
      </div>
    )
  }
  if (sync.linked) {
    return (
      <>
        <div className="f-share-row">
          <span>{sync.code ? 'This is the family’s main phone' : `Connected to ${her}'s phone`}</span>
          <span className={`f-chip ${sync.phase === 'live' ? 'continue' : sync.phase === 'error' ? 'stop' : 'muted'}`}>{PHASE_LABEL[sync.phase]}</span>
        </div>
        {sync.error && <p className="f-muted">{sync.error}</p>}
        {sync.code && <p className="f-muted">Family code for other phones: {sync.code.slice(0, 3)} {sync.code.slice(3)}</p>}
        {!sync.code && (
          <button type="button" className="f-btn ghost" onClick={leaveFamily}>
            Disconnect this phone
          </button>
        )}
      </>
    )
  }
  const join = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(await joinFamily(code))
    setBusy(false)
  }
  return (
    <form className="f-join" onSubmit={join}>
      <label htmlFor="family-code">Family code from {her}'s phone (her Settings)</label>
      <div className="f-join-row">
        <input id="family-code" inputMode="numeric" autoComplete="off" placeholder="482 913" maxLength={9} value={code} onChange={(e) => setCode(e.target.value)} />
        <button type="submit" className="f-btn" disabled={busy || code.replace(/\D/g, '').length !== 6}>
          {busy ? 'Connecting…' : 'Connect'}
        </button>
      </div>
      {error && <p className="f-join-error">{error}</p>}
    </form>
  )
}

export function TodayScreen({ state, now, openVisit, onConnect }: P & { openVisit: (id: string) => void; onConnect: () => void }) {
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
    const bits = [
      ...wb.notices.map((n) => `${noticeLabel(n.kind, n.value)} at ${timeLabel(n.at)}`),
      ...wb.missed.map((d) => `${d.med.name} (${clockLabel(d.slot.time, 'en')}) not taken yet`),
    ]
    if (wb.wristbandOff) bits.push('clip is not connected')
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

      <ConnectCard her={her} onConnect={onConnect} />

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
            <HeartPulse size={16} aria-hidden="true" /> Simulated clip + watch data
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
            <Private what="clip and watch data" her={her} />
          )}
        </section>
      </div>

      <HealthSection state={state} her={her} />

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
              <span className="f-visit-text">{visitText(latest)}</span>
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
              <span className="f-visit-text">{visitText(c)}</span>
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

/** The one line under a visit in a list. */
function visitText(c: Consultation): string {
  if (c.summary.simple) return c.summary.simple
  return c.notesFailed ? 'Recorded. The notes could not be written yet.' : 'Recorded.'
}

/** The visit's recording: from this phone's store, or fetched once from the family's (then kept on this phone). */
/* Chrome's recordings carry no length, so the player shows no total time and cannot jump ahead. Asking it to seek
   far past the end makes it read the whole file once and learn the length; then back to the start. */
function findLength(e: React.SyntheticEvent<HTMLAudioElement>) {
  const a = e.currentTarget
  if (Number.isFinite(a.duration)) return
  const back = () => {
    a.removeEventListener('durationchange', back)
    a.currentTime = 0
  }
  a.addEventListener('durationchange', back)
  a.currentTime = 1e101
}

function VisitAudio({ c, her }: { c: Consultation; her: string }) {
  const [url, setUrl] = useState<string | null | 'missing'>(null)
  useEffect(() => {
    if (!c.audio) return
    let gone = false
    let made: string | null = null
    const find = async (): Promise<Blob | null> => {
      const here = await loadVisitAudio(c.id).catch(() => undefined)
      if (here) return here
      if (!c.audio?.shared) return null
      const fetched = await fetchRecording(c.id).catch(() => null)
      if (fetched) await saveVisitAudio(c.id, fetched).catch(() => {})
      return fetched
    }
    void find().then((blob) => {
      if (gone) return
      if (!blob) return setUrl('missing')
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      gone = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [c.id, c.audio?.shared])
  if (!c.audio) return null
  return (
    <section className="f-card f-audio">
      <h2 className="f-card-label">
        <AudioLines size={16} aria-hidden="true" /> Recording · {Math.max(1, Math.round(c.durationS / 60))} min
      </h2>
      {url === 'missing' ? (
        <p className="f-muted">The recording is still on {her}'s phone. It arrives here when her phone is online.</p>
      ) : url ? (
        <audio controls preload="metadata" src={url} onLoadedMetadata={findLength} />
      ) : (
        <p className="f-muted">Loading…</p>
      )}
    </section>
  )
}

function RetryNotes({ c }: { c: Consultation }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const again = async () => {
    setBusy(true)
    setFailed(false)
    const state = getState()
    const next = await retryNotes(c, state, state.settings.elderLang)
    if (next) actions.replaceConsultation(next)
    else setFailed(true)
    setBusy(false)
  }
  return (
    <section className="f-card f-simple">
      <h2 className="f-card-label">
        <TriangleExclamationPoint size={16} aria-hidden="true" /> The notes could not be written
      </h2>
      <p>{c.transcript.length ? 'The visit was recorded and written down, but the summary failed (no internet or a busy service).' : 'Only the recording was kept: nothing could be written down.'}</p>
      {c.transcript.length > 0 && (
        <button type="button" className="f-btn" onClick={again} disabled={busy}>
          <RotateCcw size={16} aria-hidden="true" /> {busy ? 'Writing the notes…' : 'Write the notes again'}
        </button>
      )}
      {failed && <p className="f-muted">Still not working. Try again in a minute.</p>}
    </section>
  )
}

export function VisitDetail({ state, consultation: c, back }: { state: AppState; consultation: Consultation; back: () => void }) {
  const [showTranscript, setShowTranscript] = useState(false)
  const her = state.profile.elder.familyCallsHer
  const s = c.summary
  const speciality = c.doctor.speciality ? `${c.doctor.speciality} · ` : ''
  return (
    <div className="f-scroll scroll screen-enter">
      <button type="button" className="f-back" onClick={back}>
        <ChevronLeft size={20} aria-hidden="true" /> Visits
      </button>
      <header className="f-visit-head">
        <h1 className="f-page-title">{c.doctor.name === 'Doctor' ? 'Doctor visit' : c.doctor.name}</h1>
        <p className="f-visit-meta">
          {speciality}
          {shortDate(c.at)}, {timeLabel(c.at)} · {Math.max(1, Math.round(c.durationS / 60))} min
          {c.spokenLanguages.length > 0 && ` · spoken in ${c.spokenLanguages.join(' + ')}`}
        </p>
      </header>

      <VisitAudio c={c} her={her} />

      {c.notesFailed ? (
        <RetryNotes c={c} />
      ) : (
        <>
          <p className="f-muted f-check-note">Made from the recording. Check the medicines against the doctor's prescription.</p>

          <section className="f-card f-simple">
            <h2 className="f-card-label">In simple words</h2>
            <p>{s.simple}</p>
          </section>
        </>
      )}

      {s.medicines.length > 0 && <h2 className="f-section">Medicines</h2>}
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

      {s.instructions.length > 0 && (
        <>
          <h2 className="f-section">What to do</h2>
          <ul className="f-list">
            {s.instructions.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </>
      )}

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

      {c.transcript.length > 0 && (
        <button type="button" className="f-transcript-toggle" onClick={() => setShowTranscript((v) => !v)} aria-expanded={showTranscript}>
          Full transcript ({c.transcript.length} lines)
          <ChevronDown size={18} aria-hidden="true" style={{ transform: showTranscript ? 'rotate(180deg)' : undefined }} />
        </button>
      )}
      {showTranscript && c.transcript.length > 0 && (
        <ol className="f-transcript" lang={scriptLang(c.transcript.map((x) => x.text), state.settings.elderLang)}>
          {c.transcript.map((seg, i) => (
            <li key={i} className={seg.speaker}>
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
    ['Health from the clip and watch', s.wristband],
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

      <h2 className="f-section">{her}’s clip</h2>
      <a className="f-card f-link-card" href="?view=clip" target="_blank" rel="noopener">
        <span className="f-link-icon">
          <Rotate3d size={20} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <span className="f-link-text">
          <strong>Explore the APNE Clip</strong>
          <span className="f-muted">The three buttons, the lights and the sounds, in 3D</span>
        </span>
        <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden="true" className="f-link-go" />
      </a>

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
        <Connection state={state} her={her} />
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
