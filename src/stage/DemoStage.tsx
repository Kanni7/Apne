import { useEffect, useState } from 'react'
import { ElderApp } from '../elder/ElderApp'
import { FamilyApp } from '../family/FamilyApp'
import { Aashna } from '../shared/Aashna'
import { PHONE_H, PHONE_W, PhoneFrame } from './PhoneFrame'
import { WearablePanel } from './WearablePanel'
import './stage.css'

const TOP = 76
const CAPTION = 46
const PAD = 28
const PANEL = 290
const GAP = 40

function useScale(phones: number, withPanel: boolean) {
  const calc = () => {
    const h = (window.innerHeight - TOP - CAPTION - PAD) / PHONE_H
    const w = (window.innerWidth - PAD * 2 - (withPanel ? PANEL + GAP : 0) - GAP * (phones - 1)) / (PHONE_W * phones)
    return Math.max(0.45, Math.min(1, h, w))
  }
  const [scale, setScale] = useState(calc)
  useEffect(() => {
    const on = () => setScale(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phones, withPanel])
  return scale
}

/** The laptop view: the parent's phone and the family's phone side by side, with the presenter's controls. */
export function DemoStage({ only }: { only?: 'elder' | 'family' }) {
  const scale = useScale(only ? 1 : 2, !only)
  return (
    <div className="stage">
      <header className="stage-top">
        <div className="stage-brand">
          <Aashna mood="happy" size={44} label="" />
          <span className="stage-word">APNE</span>
        </div>
      </header>

      <div className="stage-body">
        {only !== 'family' && (
          <figure className="stage-phone">
            <PhoneFrame scale={scale} label="Kamala's phone, parent app">
              <ElderApp />
            </PhoneFrame>
            <figcaption>
              <b>Kamala's phone</b> · Parent · Jaipur
            </figcaption>
          </figure>
        )}

        {only !== 'elder' && (
          <figure className="stage-phone">
            <PhoneFrame scale={scale} label="Priya's phone, family app">
              <FamilyApp />
            </PhoneFrame>
            <figcaption>
              <b>Priya's phone</b> · Daughter · Bengaluru
            </figcaption>
          </figure>
        )}

        {!only && <WearablePanel />}
      </div>
    </div>
  )
}
