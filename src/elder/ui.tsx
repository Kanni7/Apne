import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import type { T } from '../i18n'

export function ScreenHeader({ title, onBack, t }: { title: string; onBack: () => void; t: T }) {
  return (
    <header className="e-header">
      <button type="button" className="e-back" onClick={onBack}>
        <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
        <span>{t('back')}</span>
      </button>
      <h1 className="e-title">{title}</h1>
    </header>
  )
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="e-screen screen-enter">
      <div className="e-scroll scroll">{children}</div>
      {footer}
    </div>
  )
}

export function Switch({ on, onChange, label, sub, locked, onText, offText }: {
  on: boolean
  onChange?: (v: boolean) => void
  label: string
  sub?: string
  locked?: boolean
  onText: string
  offText: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-disabled={locked || undefined}
      className={`e-switch-row${locked ? ' locked' : ''}`}
      onClick={() => !locked && onChange?.(!on)}
    >
      <span className="e-switch-text">
        <span className="e-switch-label">{label}</span>
        <span className="e-switch-sub">{sub ?? (on ? onText : offText)}</span>
      </span>
      <span className={`e-switch${on ? ' on' : ''}`} aria-hidden="true">
        <span className="e-switch-knob" />
      </span>
    </button>
  )
}
