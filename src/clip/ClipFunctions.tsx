import { useState } from 'react'
import './clip.css'

const BUTTON_FUNCTIONS = [
  {
    id: 'talk',
    name: 'Talk (Green · Center primary)',
    summary: 'Opens Aashna on the Home screen and starts or stops listening.',
    cases: 'Works when idle on any screen — paused during calls, Doctor Mode recording, notices, reminders, fall checks, or alerts.',
  },
  {
    id: 'help',
    name: 'Help / SOS (Red · Bottom-left triangle)',
    summary: 'Starts a 5-second SOS countdown, then alerts family.',
    cases: 'Works anytime the clip is connected, unless an alert, countdown, or fall check is already active.',
  },
  {
    id: 'yes',
    name: 'Yes (Blue · Bottom-right pill)',
    summary: 'Single confirmation and cancel button.',
    cases: 'Cancels SOS within 5s · Confirms "I\'m okay" on a fall check · Marks medicine taken on a ringing reminder.',
  },
] as const

export function ClipFunctionsButton({ open, onToggle, className = '' }: { open: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      className={`clip-fn-btn${open ? ' on' : ''}${className ? ' ' + className : ''}`}
      aria-expanded={open}
      onClick={onToggle}
    >
      Functions
    </button>
  )
}

export function ClipFunctionsList({ className = '' }: { className?: string }) {
  return (
    <div className={`clip-fn-box${className ? ' ' + className : ''}`} role="region" aria-label="Clip button functions">
      {BUTTON_FUNCTIONS.map(item => (
        <div key={item.id} className="clip-fn-item">
          <p className="clip-fn-title">
            <span className={`clip-fn-dot ${item.id}`} aria-hidden="true" />
            {item.name}
          </p>
          <p className="clip-fn-desc">{item.summary}</p>
          <p className="clip-fn-cases">{item.cases}</p>
        </div>
      ))}
    </div>
  )
}

export function ClipFunctions({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`clip-fn-wrap${className ? ' ' + className : ''}`}>
      <ClipFunctionsButton open={open} onToggle={() => setOpen(v => !v)} />
      {open && <ClipFunctionsList />}
    </div>
  )
}
