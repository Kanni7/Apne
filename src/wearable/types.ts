/* The contract between APNE and any wristband. The simulator implements it today; the teammate's hardware will
   implement it later (most likely over Web Bluetooth), and nothing else in the app has to change. */
import type { WatchMetrics } from '../state/types'

export type ClipButton = 'help' | 'talk' | 'yes'

export type WearableEvent =
  | { type: 'button'; at: number; button: ClipButton }
  /** metrics: whichever of the other readings the band has new values for (a band without a sensor leaves it out). */
  | { type: 'reading'; at: number; heartRate: number; steps: number; battery: number; metrics?: Partial<WatchMetrics> }
  | { type: 'connection'; at: number; connected: boolean }
  /** The band's own fall detector fired. confidence 0..1. */
  | { type: 'fall'; at: number; confidence: number }

export interface WearableSource {
  readonly kind: 'simulator' | 'ble'
  start(): void
  stop(): void
  subscribe(listener: (e: WearableEvent) => void): () => void
}
