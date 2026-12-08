import { Bell, HeartPulse, House, Phone, Settings, Siren, Stethoscope } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNow } from '../shared/hooks'
import { openAlert } from '../state/selectors'
import { actions, useAppState } from '../state/store'
import { AlertsScreen, FamilySettings, TodayScreen, VisitDetail, VisitsScreen } from './screens'
import { openNotices } from '../wearable/health'
import { noticeAdvice, noticeLabel, noticeSource, timeLabel } from './shared'
import './family.css'

type Tab = 'today' | 'visits' | 'alerts' | 'settings'

const TABS: { id: Tab; label: string; icon: typeof House }[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'visits', label: 'Visits', icon: Stethoscope },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

/** The child's phone: one sentence that answers "is Amma okay?", then the detail behind it. */
export function FamilyApp({ onSwitchToElder }: { onSwitchToElder?: () => void }) {
  const state = useAppState()
  const now = useNow(15_000)
  const [tab, setTab] = useState<Tab>('today')
  const [visitId, setVisitId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const alert = openAlert(state.alerts)
  const her = state.profile.elder.familyCallsHer
  const me = state.profile.familyUser.name
  // The newest wristband notice nobody has looked at yet (only when she shares the wristband).
  const notice = state.sharing.wristband ? openNotices(state.notices, now.getTime())[0] : undefined

  // Buzz the phone once for each new emergency.
  const buzzed = useRef<string | null>(null)
  useEffect(() => {
    if (alert?.status === 'active' && buzzed.current !== alert.id) {
      buzzed.current = alert.id
      navigator.vibrate?.([400, 160, 400, 160, 400])
    }
  }, [alert])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(id)
  }, [toast])

  const visit = visitId ? state.consultations.find((c) => c.id === visitId) : undefined
  const openVisit = (id: string) => {
    setTab('visits')
    setVisitId(id)
  }

  let body
  if (visit) body = <VisitDetail state={state} consultation={visit} back={() => setVisitId(null)} />
  else if (tab === 'visits') body = <VisitsScreen state={state} now={now} openVisit={openVisit} />
  else if (tab === 'alerts') body = <AlertsScreen state={state} now={now} />
  else if (tab === 'settings') body = <FamilySettings state={state} onSwitchToElder={onSwitchToElder} />
  else body = <TodayScreen state={state} now={now} openVisit={openVisit} onConnect={() => setTab('settings')} />

  return (
    <div className="app-root family" lang="en">
      {alert && (
        <div className={`f-alert ${alert.status}`} role="alert">
          <div className="f-alert-head">
            <Siren size={22} aria-hidden="true" />
            <div>
              <p className="f-alert-h">{alert.kind === 'sos' ? `${her} pressed Help` : `Possible fall — ${her} needs help`}</p>
              <p className="f-alert-s">
                {timeLabel(alert.at)} · {alert.status === 'acknowledged' ? `${alert.ackBy} is handling it` : 'Nobody has responded yet'}
              </p>
            </div>
          </div>
          <div className="f-alert-actions">
            <button type="button" className="f-alert-btn primary" onClick={() => setToast(`Calling ${her}…`)}>
              <Phone size={18} aria-hidden="true" /> Call {her}
            </button>
            {alert.status === 'active' ? (
              <button type="button" className="f-alert-btn" onClick={() => actions.acknowledgeAlert(alert.id, me)}>
                I'm on it
              </button>
            ) : (
              <button type="button" className="f-alert-btn" onClick={() => actions.resolveAlert(alert.id)}>
                She's okay
              </button>
            )}
          </div>
        </div>
      )}

      {!alert && notice && (
        <div className="f-alert f-notice" role="status">
          <div className="f-alert-head">
            <HeartPulse size={22} aria-hidden="true" />
            <div>
              <p className="f-alert-h">{noticeLabel(notice.kind, notice.value)}</p>
              <p className="f-alert-s">
                {noticeSource(notice.kind)} · {timeLabel(notice.at)} ·{' '}
                {notice.her === 'ok' ? `${her} said she is okay` : notice.her === 'call' ? `${her} asked to talk to you` : `No answer from ${her} yet`}
              </p>
              <p className="f-notice-advice">{noticeAdvice(notice.kind, her)}</p>
            </div>
          </div>
          <div className="f-alert-actions">
            <button type="button" className="f-alert-btn primary" onClick={() => setToast(`Calling ${her}…`)}>
              <Phone size={18} aria-hidden="true" /> Call {her}
            </button>
            <button type="button" className="f-alert-btn" onClick={() => actions.seeNotice(notice.id, me)}>
              Seen
            </button>
          </div>
        </div>
      )}

      <main className="f-main" key={visit ? `v-${visit.id}` : tab}>
        {body}
      </main>

      <nav className="f-tabs" aria-label="Sections">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            type="button"
            className={`f-tab${tab === tb.id ? ' on' : ''}`}
            aria-current={tab === tb.id ? 'page' : undefined}
            onClick={() => {
              setTab(tb.id)
              setVisitId(null)
            }}
          >
            <tb.icon size={22} strokeWidth={tab === tb.id ? 2.4 : 2} aria-hidden="true" />
            <span>{tb.label}</span>
            {tb.id === 'alerts' && alert && <span className="f-tab-dot" aria-label="active alert" />}
          </button>
        ))}
      </nav>

      {toast && (
        <div className="f-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
