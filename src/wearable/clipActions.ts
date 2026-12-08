import type { ClipButton } from './types'
import type { Alert } from '../state/types'

interface ParentScreen {
  sosAt: number | null
  alert: boolean
  fallCheck: boolean
  canTalk: boolean
}

export function clipAction(button: ClipButton, screen: ParentScreen, now = Date.now()) {
  if (screen.alert) return
  if (screen.fallCheck) return button === 'yes' ? 'okay' : undefined
  if (screen.sosAt !== null) return button === 'yes' && now - screen.sosAt < 5000 ? 'cancel' : undefined
  if (button === 'help') return 'countdown'
  if (button === 'talk' && screen.canTalk) return 'talk'
}

export function clipLight(alert: Alert | undefined, fallCheck: boolean) {
  if (alert?.status === 'acknowledged') return 'coming'
  return alert || fallCheck ? 'help' : 'idle'
}
