import { BellRing, Bluetooth, BluetoothOff, HeartPulse, PersonStanding, RotateCcw } from 'lucide-react'
import { alarmActions } from '../elder/alarm'
import { dosesForDay } from '../state/selectors'
import { clockLabel } from '../state/time'
import { LANG_NAMES } from '../i18n'
import { actions, useAppState } from '../state/store'
import { LANGS } from '../state/types'
import { useWake, wakeActions } from '../voice/wakeStore'
import { syncConfigured, useSync } from '../sync/sync'
import { showCode } from '../sync/wire'
import { simulator } from '../wearable/simulator'

/** The presenter's controls beside the phones: free or premium, the parent's language, hands-free, and the wristband. */
export function WearablePanel() {
  const state = useAppState()
  const w = state.wearable
  const { premium } = state.settings
  const busy = !!state.fallCheck || state.alerts.some((a) => a.status !== 'resolved')
  const wake = useWake()
  const sync = useSync()
  // The dose the reminder button rings: the next one not taken (or, late in the day, one she missed).
  const doses = dosesForDay(state, new Date())
  const next = doses.find((d) => d.status === 'upcoming') ?? doses.find((d) => d.status === 'missed' || d.status === 'due')
  return (
    <aside className="panel">
      <section className="panel-card">
        <h2>Version</h2>
        <div className="panel-seg two" role="radiogroup" aria-label="Version">
          <button type="button" role="radio" aria-checked={!premium} className={premium ? '' : 'on'} onClick={() => actions.setPremium(false)}>
            Free
          </button>
          <button type="button" role="radio" aria-checked={premium} className={premium ? 'on' : ''} onClick={() => actions.setPremium(true)}>
            Premium
          </button>
        </div>
        <p className="panel-note">{premium ? "Sarvam speech recognition, each character's own Sarvam voice" : "Chrome speech recognition, the phone's own voice"}</p>
      </section>

      <section className="panel-card">
        <h2>Language</h2>
        <div className="panel-seg" role="radiogroup" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={state.settings.elderLang === l} className={state.settings.elderLang === l ? 'on' : ''} onClick={() => actions.setElderLang(l)} lang={l}>
              {LANG_NAMES[l].native}
            </button>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <h2>“Hi Aashna”</h2>
        {wake.model && (
          <div className="panel-seg two" role="radiogroup" aria-label="Hands-free">
            <button type="button" role="radio" aria-checked={!wake.on} className={wake.on ? '' : 'on'} onClick={() => wakeActions.setOn(false)}>
              Off
            </button>
            <button type="button" role="radio" aria-checked={wake.on} className={wake.on ? 'on' : ''} onClick={() => wakeActions.setOn(true)}>
              On
            </button>
          </div>
        )}
        <p className="panel-note">
          {!wake.model ? "Teach her voice first: parent's phone → Settings → Call me by name" : wake.on ? 'Listens on this device; nothing is sent until she calls' : 'Off'}
        </p>
      </section>

      <section className="panel-card">
        <h2>Medicine reminder</h2>
        <p className="panel-note">{next ? `Next: ${next.med.name}, ${clockLabel(next.slot.time, 'en')}` : 'Every dose is taken today'}</p>
        <button type="button" className="panel-btn primary" onClick={() => next && alarmActions.ringNow(next.key)} disabled={!next || busy}>
          <BellRing size={18} aria-hidden="true" /> Ring it now
        </button>
      </section>

      <section className="panel-card">
        <h2>Wristband simulator</h2>
        <div className="band-live">
          <span className={`band-heart${w.connected ? '' : ' off'}`}>
            <HeartPulse size={22} aria-hidden="true" />
          </span>
          <span className="band-hr">{w.connected ? w.heartRate : '—'}</span>
          <span className="band-unit">bpm</span>
          <span className="band-batt">{Math.round(w.battery)}%</span>
        </div>
        {w.connected && (
          <p className="panel-note band-more">
            SpO₂ {w.metrics.spo2}% · {w.steps.toLocaleString('en-IN')} steps · {w.metrics.noiseDb} dB
          </p>
        )}
        <button type="button" className="panel-btn primary" onClick={() => simulator.triggerFall()} disabled={!w.connected || busy}>
          <PersonStanding size={18} aria-hidden="true" /> Simulate a fall
        </button>
        <button type="button" className="panel-btn" onClick={() => simulator.setConnected(!w.connected)}>
          {w.connected ? <BluetoothOff size={16} aria-hidden="true" /> : <Bluetooth size={16} aria-hidden="true" />}
          {w.connected ? 'Disconnect band' : 'Reconnect band'}
        </button>
        <p className="panel-note band-trouble-h">Make the band notice</p>
        <div className="band-trouble">
          <button type="button" className="panel-btn" onClick={() => simulator.reportTrouble('spo2_low')} disabled={!w.connected || busy}>
            Low oxygen
          </button>
          <button type="button" className="panel-btn" onClick={() => simulator.reportTrouble('rhythm_irregular')} disabled={!w.connected || busy}>
            Uneven beat
          </button>
          <button type="button" className="panel-btn" onClick={() => simulator.reportTrouble('steadiness_low')} disabled={!w.connected || busy}>
            Unsteady
          </button>
        </div>
      </section>

      {syncConfigured && (
        <section className="panel-card">
          <h2>Family's own phone</h2>
          {sync.code ? (
            <>
              <p className="band-hr">{showCode(sync.code)}</p>
              <p className="panel-note">
                Family app on any phone → Settings → enter this code. {sync.phase === 'live' ? 'Live.' : sync.phase === 'error' ? sync.error : sync.phase === 'offline' ? 'Offline.' : 'Connecting…'}
              </p>
            </>
          ) : (
            <p className="panel-note">{sync.error ?? 'Connecting…'}</p>
          )}
        </section>
      )}

      <button type="button" className="panel-btn ghost" onClick={() => actions.resetDemo()}>
        <RotateCcw size={15} aria-hidden="true" /> Reset demo
      </button>
    </aside>
  )
}
