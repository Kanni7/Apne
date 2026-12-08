import { lazy, Suspense, useState } from 'react'
import { BellRing, Bluetooth, BluetoothOff, PersonStanding, RotateCcw } from 'lucide-react'
import { alarmActions } from '../elder/alarm'
import { dosesForDay, openAlert } from '../state/selectors'
import { clockLabel } from '../state/time'
import { LANG_NAMES } from '../i18n'
import { actions, useAppState } from '../state/store'
import { AVATAR_NAMES, LANGS } from '../state/types'
import { FREE_LANGS, LANGUAGES, onPlan } from '../../api/_lib/languages'
import { useWake, wakeActions } from '../voice/wakeStore'
import { syncConfigured, useSync } from '../sync/sync'
import { showCode } from '../sync/wire'
import { ClipFunctionsButton, ClipFunctionsList } from '../clip/ClipFunctions'
import { clipLight } from '../wearable/clipActions'
import { simulator } from '../wearable/simulator'

const ClipModel = lazy(() => import('../clip/ClipModel'))

/** The presenter's controls beside the phones: free or premium, the parent's language, hands-free, and the APNE Clip. */
export function WearablePanel() {
  const state = useAppState()
  const [showFunctions, setShowFunctions] = useState(false)
  const w = state.wearable
  const { premium } = state.settings
  const alert = openAlert(state.alerts)
  const busy = !!state.fallCheck || state.alerts.some((a) => a.status !== 'resolved')
  const look = state.settings.avatar
  const wake = useWake(look)
  const sync = useSync()
  // The dose the reminder button rings: the next one not taken (or, late in the day, one she missed).
  const doses = dosesForDay(state, new Date())
  const next = doses.find((d) => d.status === 'upcoming') ?? doses.find((d) => d.status === 'missed' || d.status === 'due')
  return (
    <aside className="panel">
      <section className="panel-card">
        <div className="panel-card-head">
          <h2>APNE Clip</h2>
          <ClipFunctionsButton open={showFunctions} onToggle={() => setShowFunctions(v => !v)} />
        </div>
        {showFunctions && <ClipFunctionsList className="dark" />}
        <Suspense fallback={<p>Loading clip…</p>}>
          <ClipModel light={clipLight(alert, !!state.fallCheck)}
            lowBattery={w.battery < 20} disabled={!w.connected} onPress={button => simulator.pressButton(button)} />
        </Suspense>
        <p className="panel-note" aria-live="polite">{!w.connected ? 'Clip offline' : alert?.status === 'acknowledged' ? 'Family acknowledged' : alert ? 'Help requested' : state.fallCheck ? 'Checking for a fall' : 'Clip connected'} · {Math.round(w.battery)}% battery</p>
        <p className="panel-note">Simulated · {w.steps.toLocaleString('en-IN')} steps · {w.metrics.noiseDb} dB</p>
        <a className="clip-link" href="?view=clip" target="_blank" rel="noopener">Explore the APNE Clip <span aria-hidden="true">↗</span></a>
        <button type="button" className="panel-btn" onClick={() => simulator.triggerFall()} disabled={!w.connected || busy}><PersonStanding size={18}/> Simulate a fall</button>
        <button type="button" className="panel-btn" onClick={() => simulator.setConnected(!w.connected)}>{w.connected ? <BluetoothOff size={16}/> : <Bluetooth size={16}/>} {w.connected ? 'Disconnect clip' : 'Reconnect clip'}</button>
      </section>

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
        <div className="panel-seg langs" role="radiogroup" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={state.settings.elderLang === l} className={state.settings.elderLang === l ? 'on' : ''}
              disabled={!onPlan(l, premium)} title={`${LANGUAGES[l].english}${onPlan(l, premium) ? '' : ' (Premium)'}`} onClick={() => actions.setElderLang(l)} lang={l} dir="auto">
              {LANG_NAMES[l].native}
            </button>
          ))}
        </div>
        <p className="panel-note">
          {premium
            ? `All ${LANGS.length - 1} Indian languages and English. Sarvam speaks 10 of them itself; the others are read by a voice that knows their letters.`
            : `${FREE_LANGS.length} languages on Free. Premium adds ${LANGS.length - FREE_LANGS.length} more.`}
        </p>
      </section>

      <section className="panel-card">
        <h2>“Hi {AVATAR_NAMES[look].en}”</h2>
        {wake.model && (
          <div className="panel-seg two" role="radiogroup" aria-label="Hands-free">
            <button type="button" role="radio" aria-checked={!wake.on} className={wake.on ? '' : 'on'} onClick={() => wakeActions.setOn(look, false)}>
              Off
            </button>
            <button type="button" role="radio" aria-checked={wake.on} className={wake.on ? 'on' : ''} onClick={() => wakeActions.setOn(look, true)}>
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
        <h2>Simulated clip + watch data</h2>
        <p className="panel-note band-trouble-h">Trigger a reading: oxygen and beat from her watch, steadiness from the clip</p>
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
