import { Suspense, lazy, useEffect, useState } from 'react'
import { ElderApp } from './elder/ElderApp'
import { FamilyApp } from './family/FamilyApp'
import { Aashna } from './shared/Aashna'
import { useMedia } from './shared/hooks'
import { DemoStage } from './stage/DemoStage'
import { actions } from './state/store'
import { startSync } from './sync/sync'
import { connectWearable, simulator } from './wearable/simulator'

type Role = 'elder' | 'family'
type View = 'stage' | Role | 'pick'

const ROLE_KEY = 'apne:role'

function readView(): View {
  const q = new URLSearchParams(window.location.search).get('view')
  if (q === 'elder' || q === 'family') return q
  const saved = localStorage.getItem(ROLE_KEY)
  if (saved === 'elder' || saved === 'family') return saved
  return 'pick'
}

function RolePicker({ choose }: { choose: (r: Role) => void }) {
  return (
    <div className="app-root picker solo">
      <Aashna mood="happy" size={150} label="" />
      <h1 className="picker-word">APNE</h1>
      <p className="picker-q">Who uses this phone?</p>
      <button type="button" className="pick elder" onClick={() => choose('elder')}>
        <span className="pick-main">I am the parent</span>
        <span className="pick-alt" lang="hi">
          मैं माता / पिता हूँ
        </span>
        <span className="pick-alt" lang="ta">
          நான் பெற்றோர்
        </span>
      </button>
      <button type="button" className="pick" onClick={() => choose('family')}>
        <span className="pick-main">I am family</span>
        <span className="pick-alt" lang="hi">
          मैं परिवार से हूँ
        </span>
        <span className="pick-alt" lang="ta">
          நான் குடும்பத்தினர்
        </span>
      </button>
      <a className="clip-link" href="?view=clip">Explore the APNE Clip</a>
    </div>
  )
}

/**
 * Laptop or big screen → the demo stage: both phones and the wristband panel, or one framed phone with ?view=elder|family.
 * A real phone → one app, full screen, chosen once and remembered (or forced with ?view=).
 */
const ClipExplorer = lazy(() => import('./clip/ClipModel').then(m => ({ default: m.ClipExplorer })))

export default function App() {
  if (new URLSearchParams(location.search).get('view') === 'clip') {
    return <Suspense fallback={<p>Loading clip…</p>}><ClipExplorer /></Suspense>
  }
  return <Phones />
}

function Phones() {
  const wide = useMedia('(min-width: 1000px) and (min-height: 620px)')
  const [role, setRole] = useState<View>(readView)
  const param = new URLSearchParams(window.location.search).get('view')
  const onStage = wide || param === 'stage'
  const stageOnly = param === 'elder' || param === 'family' ? param : undefined

  // ?plan=free or ?plan=premium: a link that opens the demo in that version (for demos on a single phone).
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get('plan')
    if (plan === 'free' || plan === 'premium') actions.setPremium(plan === 'premium')
  }, [])

  // The (simulated) wristband belongs to the parent's phone: run it wherever that phone is on screen.
  const elderVisible = onStage ? stageOnly !== 'family' : role === 'elder'
  useEffect(() => {
    if (elderVisible) return connectWearable(simulator)
  }, [elderVisible])

  // Two-phone sync (when Firebase is set up). The parent's phone, or the laptop showing both phones, owns the family.
  useEffect(() => {
    void startSync(elderVisible)
  }, [elderVisible])

  const choose = (r: Role) => {
    localStorage.setItem(ROLE_KEY, r)
    setRole(r)
  }

  if (onStage) return <DemoStage only={stageOnly} />
  if (role === 'elder') return <div className="solo"><ElderApp onSwitchToFamily={() => choose('family')} /></div>
  if (role === 'family') return <div className="solo"><FamilyApp onSwitchToElder={() => choose('elder')} /></div>
  return <RolePicker choose={choose} />
}
