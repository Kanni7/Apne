import { BatteryMedium, SignalHigh, Wifi } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNow } from '../shared/hooks'
import { hhmmOf } from '../state/time'

export const SCREEN_W = 390
export const SCREEN_H = 844
const BEZEL = 11
export const PHONE_W = SCREEN_W + BEZEL * 2
export const PHONE_H = SCREEN_H + BEZEL * 2

/** A drawn Android phone. The app inside lays out at a real phone size (390×844) and the whole phone is scaled to fit. */
export function PhoneFrame({ scale, children, label }: { scale: number; children: ReactNode; label: string }) {
  const now = useNow(10_000)
  return (
    <div className="phone-slot" style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
      <div className="phone" style={{ transform: `scale(${scale})` }} role="region" aria-label={label}>
        <div className="phone-screen">
          <div className="phone-status" aria-hidden="true">
            <span className="phone-time">{hhmmOf(now)}</span>
            <span className="phone-cam" />
            <span className="phone-icons">
              <SignalHigh size={15} strokeWidth={2.6} />
              <Wifi size={15} strokeWidth={2.6} />
              <BatteryMedium size={17} strokeWidth={2.4} />
            </span>
          </div>
          <div className="phone-app">{children}</div>
          <div className="phone-gesture" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
