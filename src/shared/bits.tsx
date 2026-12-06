import type { CSSProperties, ReactNode } from 'react'

export function Avatar({ name, color, size = 56 }: { name: string; color: string; size?: number }) {
  const initial = [...name.replace(/^(Dr\.?|डॉ\.?|டாக்டர்)\s*/u, '')][0] ?? '?'
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: '50%',
    background: `color-mix(in srgb, ${color} 16%, #fffdf9)`,
    color,
    border: `2px solid color-mix(in srgb, ${color} 30%, transparent)`,
    display: 'grid',
    placeItems: 'center',
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    fontSize: size * 0.44,
    flex: 'none',
  }
  return (
    <span style={style} aria-hidden="true">
      {initial}
    </span>
  )
}

/** A ring that empties as time runs out, with the number in the middle. */
export function CountdownRing({ left, total, size = 120, color, children }: { left: number; total: number; size?: number; color: string; children?: ReactNode }) {
  const r = size / 2 - 7
  const circ = 2 * Math.PI * r
  const frac = Math.max(0, Math.min(1, left / total))
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={8} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - frac)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 250ms linear' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{children}</div>
    </div>
  )
}
