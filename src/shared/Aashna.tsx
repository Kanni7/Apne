/* Aashna: a warm, breathing marigold shape with a face. Eyes make her read as someone to talk to rather than an
   abstract "AI orb", which matters for people who have never used a voice assistant. No mouth: lip-sync on a blob
   looks uncanny, so speech shows as a pulse driven by the voice level instead.
   Drawn on a 2D canvas (cheap enough for budget Android phones); pauses when the tab is hidden. */
import { useEffect, useRef, type RefObject } from 'react'

export type AashnaMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'concerned'

type RGB = [number, number, number]
interface Look {
  light: RGB
  mid: RGB
  deep: RGB
  glow: RGB
  /** shape wobble */
  amp: number
  /** wobble speed */
  speed: number
}

const LOOKS: Record<AashnaMood, Look> = {
  idle: { light: [255, 226, 168], mid: [242, 163, 52], deep: [210, 104, 44], glow: [245, 170, 70], amp: 0.035, speed: 0.6 },
  listening: { light: [255, 232, 180], mid: [246, 172, 64], deep: [214, 112, 50], glow: [250, 186, 90], amp: 0.05, speed: 1.1 },
  thinking: { light: [255, 224, 178], mid: [238, 154, 74], deep: [196, 96, 58], glow: [240, 160, 90], amp: 0.045, speed: 1.5 },
  speaking: { light: [255, 230, 172], mid: [245, 168, 56], deep: [212, 108, 46], glow: [250, 180, 80], amp: 0.04, speed: 0.9 },
  happy: { light: [255, 234, 176], mid: [247, 176, 62], deep: [216, 118, 50], glow: [252, 192, 96], amp: 0.045, speed: 0.8 },
  concerned: { light: [255, 228, 208], mid: [242, 160, 112], deep: [206, 108, 74], glow: [244, 166, 120], amp: 0.03, speed: 0.5 },
}

const EYE: RGB = [58, 36, 24]

interface Props {
  mood: AashnaMood
  size: number
  /** 0..1 loudness of the mic (listening) or of her voice (speaking); read every frame. */
  level?: RefObject<number>
  onPress?: () => void
  label: string
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mix = (a: RGB, b: RGB, k: number): RGB => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const rgba = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

export function Aashna({ mood, size, level, onPress, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const moodRef = useRef(mood)
  useEffect(() => {
    moodRef.current = mood
  }, [mood])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = size * dpr
    canvas.height = size * dpr
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const start = performance.now()
    let raf = 0
    let last = start
    const cur: Look = { ...LOOKS.idle, light: [...LOOKS.idle.light], mid: [...LOOKS.idle.mid], deep: [...LOOKS.idle.deep], glow: [...LOOKS.idle.glow] }
    let lv = 0
    let happy = 0
    let worried = 0
    let eyeX = 0
    let eyeY = 0
    let lookX = 0
    let lookY = 0
    let nextLook = 2
    let nextBlink = 1.5 + Math.random() * 3
    let blinkAt = -1
    const ripples: number[] = []
    let rippleClock = 0

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = ((now - start) / 1000) * (reduced ? 0.4 : 1)
      const m = moodRef.current
      const target = LOOKS[m]
      const k = 1 - Math.pow(0.02, dt)
      cur.light = mix(cur.light, target.light, k)
      cur.mid = mix(cur.mid, target.mid, k)
      cur.deep = mix(cur.deep, target.deep, k)
      cur.glow = mix(cur.glow, target.glow, k)
      cur.amp = lerp(cur.amp, target.amp, k)
      cur.speed = lerp(cur.speed, target.speed, k)
      const lvTarget = m === 'listening' || m === 'speaking' ? Math.min(1, Math.max(0, level?.current ?? 0)) : 0
      lv = lerp(lv, lvTarget, 1 - Math.pow(0.0005, dt))
      happy = lerp(happy, m === 'happy' ? 1 : 0, k)
      worried = lerp(worried, m === 'concerned' ? 1 : 0, k)

      // where the eyes look
      if (m === 'thinking') {
        lookX = 0.07
        lookY = -0.07
      } else if (m === 'listening' || m === 'speaking' || m === 'concerned') {
        lookX = 0
        lookY = 0
      } else if (t > nextLook) {
        lookX = (Math.random() - 0.5) * 0.08
        lookY = (Math.random() - 0.5) * 0.04
        nextLook = t + 2 + Math.random() * 3
      }
      eyeX = lerp(eyeX, lookX, 1 - Math.pow(0.001, dt))
      eyeY = lerp(eyeY, lookY, 1 - Math.pow(0.001, dt))

      // blink
      if (t > nextBlink && blinkAt < 0) blinkAt = t
      let open = 1
      if (blinkAt >= 0) {
        const p = (t - blinkAt) / 0.16
        if (p >= 1) {
          blinkAt = -1
          nextBlink = t + 2.5 + Math.random() * 3.5
        } else open = 1 - Math.sin(Math.PI * p) * 0.92
      }

      const W = size * dpr
      const c = W / 2
      const breathe = 1 + Math.sin(t * 1.3) * 0.022
      const R = W * 0.3 * breathe * (1 + lv * 0.09)
      ctx.clearRect(0, 0, W, W)

      // glow
      const glow = ctx.createRadialGradient(c, c, R * 0.55, c, c, R * 1.62)
      glow.addColorStop(0, rgba(cur.glow, 0.42 + lv * 0.2))
      glow.addColorStop(1, rgba(cur.glow, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, W)

      // listening ripples
      if (m === 'listening' && !reduced) {
        rippleClock += dt * (0.9 + lv * 2.2)
        if (rippleClock > 0.55) {
          ripples.push(0)
          rippleClock = 0
        }
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i] += dt * 0.7
        if (ripples[i] >= 1) {
          ripples.splice(i, 1)
          continue
        }
        const p = ripples[i]
        ctx.beginPath()
        ctx.arc(c, c, R * (1.02 + p * 0.6), 0, Math.PI * 2)
        ctx.strokeStyle = rgba(cur.mid, (1 - p) * 0.35)
        ctx.lineWidth = W * 0.006
        ctx.stroke()
      }

      const amp = cur.amp + lv * 0.11
      const sp = cur.speed
      const shape = (radius: number, phase: number) => {
        const n = 72
        const pts: [number, number][] = []
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          const wob =
            0.55 * Math.sin(2 * a + t * sp * 0.9 + phase) +
            0.35 * Math.sin(3 * a - t * sp * 1.3 + phase * 2.1) +
            0.22 * Math.sin(5 * a + t * sp * 1.7 + phase * 0.7) +
            lv * 0.5 * Math.sin(7 * a + t * 9)
          const r = radius * (1 + amp * wob)
          pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r * 0.98 + radius * 0.02])
        }
        ctx.beginPath()
        const mid = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
        const first = mid(pts[n - 1], pts[0])
        ctx.moveTo(first[0], first[1])
        for (let i = 0; i < n; i++) {
          const p = pts[i]
          const q = mid(p, pts[(i + 1) % n])
          ctx.quadraticCurveTo(p[0], p[1], q[0], q[1])
        }
        ctx.closePath()
      }

      // back layer for depth
      shape(R * 1.035, 2.4)
      ctx.fillStyle = rgba(cur.deep, 0.45)
      ctx.fill()

      // body
      shape(R, 0)
      const body = ctx.createRadialGradient(c - R * 0.32, c - R * 0.38, R * 0.05, c, c, R * 1.18)
      body.addColorStop(0, rgba(cur.light))
      body.addColorStop(0.55, rgba(cur.mid))
      body.addColorStop(1, rgba(cur.deep))
      ctx.fillStyle = body
      ctx.fill()

      // soft highlight
      ctx.save()
      ctx.translate(c - R * 0.34, c - R * 0.46)
      ctx.rotate(-0.55)
      const hl = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.32)
      hl.addColorStop(0, 'rgba(255,255,255,0.55)')
      hl.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.scale(1.4, 0.75)
      ctx.fillStyle = hl
      ctx.beginPath()
      ctx.arc(0, 0, R * 0.32, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // cheeks
      const cheekA = 0.16 + happy * 0.14 - worried * 0.1
      for (const sx of [-1, 1]) {
        const cx = c + sx * R * 0.5 + eyeX * R
        const cy = c + R * 0.2 + eyeY * R
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.16)
        g.addColorStop(0, `rgba(226,92,70,${Math.max(0, cheekA)})`)
        g.addColorStop(1, 'rgba(226,92,70,0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - R * 0.2, cy - R * 0.2, R * 0.4, R * 0.4)
      }

      // eyes
      const ey = c - R * 0.04 + eyeY * R
      for (const sx of [-1, 1]) {
        const ex = c + sx * R * 0.27 + eyeX * R
        ctx.fillStyle = rgba(EYE)
        ctx.strokeStyle = rgba(EYE)
        if (happy > 0.5) {
          // smiling eyes: ∩
          ctx.lineWidth = R * 0.075
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.arc(ex, ey + R * 0.05, R * 0.085, Math.PI * 1.12, Math.PI * 1.88)
          ctx.stroke()
        } else {
          const h = R * (0.155 + lv * 0.02 + worried * 0.02) * open * (1 - happy * 0.6)
          ctx.beginPath()
          ctx.ellipse(ex, ey, R * 0.075, Math.max(R * 0.012, h), 0, 0, Math.PI * 2)
          ctx.fill()
          // catch-light
          if (open > 0.6) {
            ctx.fillStyle = 'rgba(255,255,255,0.85)'
            ctx.beginPath()
            ctx.arc(ex + R * 0.022, ey - h * 0.42, R * 0.022, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      // thinking: three dots circling
      if (m === 'thinking') {
        for (let i = 0; i < 3; i++) {
          const a = t * 1.8 - i * 0.45 - Math.PI / 2
          ctx.fillStyle = rgba(cur.deep, 0.75 - i * 0.2)
          ctx.beginPath()
          ctx.arc(c + Math.cos(a) * R * 1.3, c + Math.sin(a) * R * 1.3, W * (0.016 - i * 0.003), 0, Math.PI * 2)
          ctx.fill()
        }
      }

      raf = requestAnimationFrame(draw)
    }

    const onVis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
    }
    raf = requestAnimationFrame(draw)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [size, level])

  const canvas = <canvas ref={canvasRef} style={{ width: size, height: size, display: 'block' }} aria-hidden="true" />
  if (!onPress) return <div style={{ width: size, height: size }}>{canvas}</div>
  return (
    <button type="button" className="aashna-btn" onClick={onPress} aria-label={label} style={{ width: size, height: size, borderRadius: '50%' }}>
      {canvas}
    </button>
  )
}
