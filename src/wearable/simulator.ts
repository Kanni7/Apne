/* A pretend wristband: a heart rate that wanders around a resting value, steps during the day, a slowly draining
   battery, blood oxygen and the sound around her now and then, the day's activity from the steps, and a "fall" that
   the demo panel can trigger. Shown as the APNE Clip ("Simulated clip data") on the presenter's panel. Overnight readings (sleep,
   HRV, resting heart rate…) come once a day from metrics.ts. */
import { actions, getState } from '../state/store'
import { activityFromSteps } from './metrics'
import type { HealthNoticeKind } from '../state/types'
import { emitClipPress } from './clipBus'
import type { ClipButton, WearableEvent, WearableSource } from './types'

export class SimulatedWristband implements WearableSource {
  readonly kind = 'simulator' as const
  private listeners = new Set<(e: WearableEvent) => void>()
  private timer = 0
  private connected = true
  private hr = 74
  private steps = 0
  private battery = 82
  private spo2 = 97
  private noiseDb = 48

  constructor(private everyMs = 3000) {}

  start() {
    if (this.timer) return
    const w = getState().wearable
    this.connected = w.connected
    this.hr = w.heartRate
    this.steps = w.steps
    this.battery = w.battery
    this.spo2 = w.metrics.spo2
    this.noiseDb = w.metrics.noiseDb
    this.timer = window.setInterval(() => this.tick(), this.everyMs)
  }

  stop() {
    clearInterval(this.timer)
    this.timer = 0
  }

  subscribe(listener: (e: WearableEvent) => void) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Demo control: the band reports a fall. */
  triggerFall() {
    if (!this.connected) return
    this.hr = Math.min(118, this.hr + 22)
    this.emit({ type: 'fall', at: Date.now(), confidence: 0.86 })
  }

  /** Demo control: a reading that needs attention. Oxygen climbs back on its own over a few minutes; the rhythm and
      steadiness stay until the band's next overnight summary (or Reset demo). */
  reportTrouble(kind: HealthNoticeKind) {
    if (!this.connected) return
    if (kind === 'spo2_low') this.spo2 = 89
    const metrics =
      kind === 'spo2_low' ? { spo2: this.spo2 } : kind === 'rhythm_irregular' ? { rhythmRegular: false } : { steadiness: 'low' as const }
    if (kind === 'rhythm_irregular') this.hr = Math.min(110, this.hr + 14)
    this.emit({ type: 'reading', at: Date.now(), heartRate: Math.round(this.hr), steps: this.steps, battery: this.battery, metrics })
  }

  pressButton(button: ClipButton) {
    if (this.connected && getState().wearable.connected) this.emit({ type: 'button', at: Date.now(), button })
  }

  setConnected(connected: boolean) {
    this.connected = connected
    this.emit({ type: 'connection', at: Date.now(), connected })
  }

  private tick() {
    if (!this.connected) return
    const h = new Date().getHours()
    const awake = h >= 6 && h < 22
    // drift back towards a resting ~74 after any spike
    this.hr += (74 - this.hr) * 0.15 + (Math.random() - 0.5) * 4
    this.hr = Math.max(58, Math.min(125, this.hr))
    if (awake) this.steps += Math.round(Math.random() * 14)
    this.battery = Math.max(5, this.battery - 0.02)
    // A watch takes blood oxygen as an occasional spot reading, not continuously.
    if (Math.random() < 0.1) {
      this.spo2 = this.spo2 < 94 ? this.spo2 + 1 : Math.max(94, Math.min(99, this.spo2 + Math.round((Math.random() - 0.5) * 2.4)))
    }
    // Quiet house, with the TV or the pressure cooker now and then.
    this.noiseDb += (48 - this.noiseDb) * 0.2 + (Math.random() - 0.5) * 6 + (awake && Math.random() < 0.05 ? 18 : 0)
    this.noiseDb = Math.max(35, Math.min(85, this.noiseDb))
    const now = new Date()
    this.emit({
      type: 'reading',
      at: now.getTime(),
      heartRate: Math.round(this.hr),
      steps: this.steps,
      battery: this.battery,
      metrics: { spo2: this.spo2, noiseDb: Math.round(this.noiseDb), ...activityFromSteps(this.steps, now) },
    })
  }

  private emit(e: WearableEvent) {
    for (const l of this.listeners) l(e)
  }
}

export const simulator = new SimulatedWristband()

/** Feed any wristband's events into the family's shared state. */
export function connectWearable(source: WearableSource): () => void {
  const off = source.subscribe((e) => {
    if (e.type === 'reading') {
      const prev = getState().wearable
      actions.updateWearable({
        heartRate: e.heartRate,
        steps: e.steps,
        battery: e.battery,
        lastSync: e.at,
        hrHistory: [...prev.hrHistory.slice(-27), e.heartRate],
        metrics: { ...prev.metrics, ...e.metrics },
      })
    } else if (e.type === 'connection') {
      actions.updateWearable({ connected: e.connected, lastSync: e.at })
    } else if (e.type === 'button') {
      emitClipPress(e.button)
    } else if (e.type === 'fall') {
      actions.startFallCheck()
    }
  })
  source.start()
  return () => {
    off()
    source.stop()
  }
}
