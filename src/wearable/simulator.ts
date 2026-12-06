/* A pretend wristband: a heart rate that wanders around a resting value, steps during the day, a slowly draining
   battery, and a "fall" that the demo panel can trigger. Labelled "Wristband simulator" on the presenter's panel. */
import { actions, getState } from '../state/store'
import type { WearableEvent, WearableSource } from './types'

export class SimulatedWristband implements WearableSource {
  readonly kind = 'simulator' as const
  private listeners = new Set<(e: WearableEvent) => void>()
  private timer = 0
  private connected = true
  private hr = 74
  private steps = 0
  private battery = 82

  constructor(private everyMs = 3000) {}

  start() {
    if (this.timer) return
    const w = getState().wearable
    this.connected = w.connected
    this.hr = w.heartRate
    this.steps = w.steps
    this.battery = w.battery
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
    this.emit({ type: 'reading', at: Date.now(), heartRate: Math.round(this.hr), steps: this.steps, battery: this.battery })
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
      const prev = getState().wearable.hrHistory
      actions.updateWearable({
        heartRate: e.heartRate,
        steps: e.steps,
        battery: e.battery,
        lastSync: e.at,
        hrHistory: [...prev.slice(-27), e.heartRate],
      })
    } else if (e.type === 'connection') {
      actions.updateWearable({ connected: e.connected, lastSync: e.at })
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
