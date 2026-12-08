import {
  Bell,
  BellRing,
  CircleCheck,
  HeartHandshake,
  MessageCircleHeart,
  Pill,
  PillBottle,
  LockKeyhole,
  Stethoscope,
  Bluetooth,
  BluetoothOff,
  HeartPulse,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { timeOfTs, clockLabel } from '../state/time'
import type { ActivityEvent, AppState, HealthNoticeKind } from '../state/types'

/** Which device noticed it: walking steadiness comes from the clip at her waist, heart and oxygen from her own watch. */
export function noticeSource(kind: HealthNoticeKind): string {
  return kind === 'steadiness_low' ? 'Clip' : 'Her watch'
}

/** What a health notice is, for the family, in a few words. */
export function noticeLabel(kind: HealthNoticeKind, value: string): string {
  if (kind === 'spo2_low') return `Low blood oxygen (${value})`
  if (kind === 'rhythm_irregular') return 'Irregular heart rhythm'
  return `Walking steadiness ${value}: higher risk of a fall`
}

/** What the family can do about it. */
export function noticeAdvice(kind: HealthNoticeKind, her: string): string {
  if (kind === 'spo2_low') return `Call ${her} and ask if she is breathless. If she is, or it stays low, she should see a doctor today.`
  if (kind === 'rhythm_irregular') return `Not an emergency on its own. Book a doctor's visit so it can be checked with an ECG.`
  return `Ask ${her} to walk slowly and hold on to support. A doctor or physiotherapist can help with balance.`
}

type Icon = ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' }>

export function eventView(e: ActivityEvent, state: AppState): { icon: Icon; text: string; tone: 'ok' | 'info' | 'warn' | 'alert' } {
  const her = state.profile.elder.familyCallsHer
  switch (e.kind) {
    case 'dose_taken':
      return { icon: Pill, text: `Took ${e.medName} (${clockLabel(e.time, 'en')} dose)${e.by === 'family' ? ' · marked by family' : ''}`, tone: 'ok' }
    case 'chat':
      return { icon: MessageCircleHeart, text: `Talked with Aashna for ${e.minutes} min`, tone: 'info' }
    case 'fall_ok':
      return { icon: HeartHandshake, text: `Possible fall detected — ${her} said she is okay`, tone: 'warn' }
    case 'alert':
      return { icon: BellRing, text: e.alertKind === 'sos' ? `${her} pressed Help` : 'Possible fall — family alerted', tone: 'alert' }
    case 'alert_ack':
      return { icon: Bell, text: `${e.by} responded to the alert`, tone: 'info' }
    case 'alert_resolved':
      return { icon: CircleCheck, text: `Alert closed — ${her} is okay`, tone: 'ok' }
    case 'consultation':
      return { icon: Stethoscope, text: `Doctor visit recorded · ${e.doctor}`, tone: 'info' }
    case 'wristband':
      return { icon: e.connected ? Bluetooth : BluetoothOff, text: e.connected ? 'Clip connected' : 'Clip disconnected', tone: e.connected ? 'info' : 'warn' }
    case 'reminder_added':
      return { icon: PillBottle, text: `New reminder added: ${e.medName}`, tone: 'info' }
    case 'health':
      return { icon: HeartPulse, text: `${noticeSource(e.notice)}: ${noticeLabel(e.notice, e.value)}`, tone: 'warn' }
  }
}

/** Which events the family may see, given what the parent shares. Alerts are always visible. */
export function visibleEvent(e: ActivityEvent, state: AppState): boolean {
  const s = state.sharing
  if (e.kind === 'dose_taken' || e.kind === 'reminder_added') return s.medicines
  if (e.kind === 'chat') return s.chats
  if (e.kind === 'consultation') return s.doctorVisits
  if (e.kind === 'wristband' || e.kind === 'health') return s.wristband
  return true
}

export function Private({ what, her }: { what: string; her: string }) {
  return (
    <div className="f-private">
      <LockKeyhole size={18} aria-hidden="true" />
      <span>
        {her} keeps {what} private.
      </span>
    </div>
  )
}

export const timeLabel = (ts: number) => clockLabel(timeOfTs(ts), 'en')
