import { useEffect, useRef, useState } from 'react'
import { createClipRenderer, type ClipLight } from './renderer'
import type { ClipButton } from '../wearable/types'
import { ClipFunctionsButton, ClipFunctionsList } from './ClipFunctions'
import { CLIP_CUES, playClipClick, playClipCue, type ClipCue } from './sounds'
import './clip.css'

/** The words printed on the clip's keys, used for the on-screen keys too. */
const KEY_NAMES: Record<ClipButton, string> = { talk: 'Talk', help: 'SOS', yes: 'Confirm' }

interface Props {
  light?: ClipLight
  lowBattery?: boolean
  disabled?: boolean
  onPress?: (button: ClipButton) => void
}

export default function ClipModel({ light = 'idle', lowBattery = false, disabled, onPress }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof createClipRenderer> | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; distance: number; key?: ClipButton } | null>(null)
  // The key held down from the buttons under the model, so the 3D key goes down with the finger and up on release.
  const held = useRef<ClipButton | null>(null)
  const press = (button: ClipButton) => { renderer.current?.hold(button, true); playClipClick('down') }
  const release = (button: ClipButton) => { renderer.current?.hold(button, false); playClipClick('up') }
  const [failed, setFailed] = useState(false)
  const [dark, setDark] = useState(false)
  const [preview, setPreview] = useState<ClipLight>('idle')
  const appearance = { light: onPress ? light : preview, lowBattery, dark }
  const current = useRef(appearance)
  useEffect(() => { current.current = appearance; renderer.current?.setAppearance(appearance) }, [appearance.light, lowBattery, dark])
  useEffect(() => {
    const el = canvas.current!
    const abort = new AbortController()
    const lost = () => setFailed(true)
    el.addEventListener('webglcontextlost', lost)
    async function load() {
      try {
        const res = await fetch(import.meta.env.BASE_URL+'clip/apne-clip.glb', { signal: abort.signal })
        if (!res.ok) throw new Error('Model unavailable')
        const bytes = await res.arrayBuffer()
        if (abort.signal.aborted) return
        renderer.current = createClipRenderer(el, bytes)
        renderer.current.setAppearance(current.current)
      } catch { if (!abort.signal.aborted) setFailed(true) }
    }
    void load()
    return () => { abort.abort(); el.removeEventListener('webglcontextlost', lost); renderer.current?.dispose(); renderer.current = null }
  }, [])
  return <div className="clip-model">
    {failed && <img className="clip-poster" src={import.meta.env.BASE_URL+'clip/front.png'} alt="APNE waist clip with a green Talk circle, a red SOS triangle and a blue Confirm pill"/>}
    <canvas ref={canvas} hidden={failed} aria-label="APNE clip, drag to rotate" onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      const key = disabled ? undefined : renderer.current?.pick(e.clientX, e.clientY)
      if (key) press(key)
      drag.current = { id: e.pointerId, x:e.clientX, y:e.clientY, distance:0, key }
    }} onPointerMove={e => {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      const dx=e.clientX-d.x, dy=e.clientY-d.y
      d.distance += Math.hypot(dx,dy)
      if (d.distance > 5) {
        // A drag that began on a key turns the clip instead; the key comes back up without counting as a press.
        if (d.key) { renderer.current?.hold(d.key, false); d.key = undefined }
        renderer.current?.rotate(dx,dy)
      }
      d.x=e.clientX; d.y=e.clientY
    }} onPointerCancel={() => {
      if (drag.current?.key) renderer.current?.hold(drag.current.key, false)
      drag.current=null
    }} onPointerUp={e => {
      const d=drag.current
      drag.current=null
      if (d?.id !== e.pointerId || !d.key) return
      release(d.key)
      if (onPress && d.distance <= 5) onPress(d.key)
    }}/>
    {onPress ? <div className="clip-keys" role="group" aria-label="Clip controls">
      {(['talk','help','yes'] as const).map(b => (
        <button key={b} disabled={disabled} className={'clip-key '+b}
          onPointerDown={e => { if (e.button !== 0) return; held.current = b; press(b) }}
          onPointerUp={() => { if (held.current === b) { held.current = null; release(b) } }}
          onPointerLeave={() => { if (held.current === b) { held.current = null; renderer.current?.hold(b, false) } }}
          onPointerCancel={() => { if (held.current === b) { held.current = null; renderer.current?.hold(b, false) } }}
          onClick={e => {
            // From the keyboard there is no pointer: play the whole press on the model.
            if (e.detail === 0) { renderer.current?.tap(b); playClipClick('down') }
            onPress(b)
          }}>
          {b === 'help' && (
            <svg className="clip-tri" viewBox="0 0 104 60" aria-hidden="true">
              <path d="M 56 7.5 L 96.4 53.25 Q 101 58.5 94 58.5 L 10 58.5 Q 3 58.5 7.6 53.25 L 48 7.5 Q 52 3 56 7.5 Z" />
            </svg>
          )}
          <span>{KEY_NAMES[b]}</span>
        </button>
      ))}
    </div> : !failed && <>
      <div className="clip-keys" aria-label="View angle">{(['Front','Side','Back'] as const).map((v,i) => <button key={v} onClick={() => renderer.current?.face(i*Math.PI/2)}>{v}</button>)}</div>
      <div className="clip-finish"><label>Finish <select value={dark?'kohl':'ivory'} onChange={e => setDark(e.target.value==='kohl')}><option value="ivory">Ivory</option><option value="kohl">Kohl</option></select></label>
      <label>Light preview <select value={preview} onChange={e=>setPreview(e.target.value as ClipLight)}><option value="idle">Idle</option><option value="help">Calling for help</option><option value="coming">Family acknowledged</option></select></label></div>
    </>}
  </div>
}

export function ClipExplorer() {
  const [cue, setCue] = useState<ClipCue>('help')
  const [showFunctions, setShowFunctions] = useState(false)
  const selected = CLIP_CUES.find(c => c.id === cue) ?? CLIP_CUES[0]
  const chooseAndPlay = (next: ClipCue) => {
    setCue(next)
    playClipCue(next)
  }
  return <main className="clip-explorer">
    <div className="clip-top">
      <a href={import.meta.env.BASE_URL}>← Back to APNE</a>
      <ClipFunctionsButton open={showFunctions} onToggle={() => setShowFunctions(v => !v)} />
    </div>
    {showFunctions && <ClipFunctionsList />}
    <h1>APNE Clip</h1><ClipModel/>
    <div className="clip-finish"><label>Sound preview
      <select value={cue} onChange={e => setCue(e.target.value as ClipCue)}>
        {CLIP_CUES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
    </label><button className="clip-play" type="button" onClick={() => playClipCue(cue)}>Play sound</button></div>
    <p className="clip-cue-note">{selected.description}</p>
    <div className="clip-cue-grid" role="group" aria-label="All clip beep types">
      {CLIP_CUES.map(c => (
        <button key={c.id} type="button" className={'clip-cue-chip' + (c.id === cue ? ' active' : '')} aria-pressed={c.id === cue} onClick={() => chooseAndPlay(c.id)}>
          {c.label}
        </button>
      ))}
    </div>
  </main>
}
