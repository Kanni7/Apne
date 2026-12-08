import { AudioLines } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { StringKey, T } from '../i18n'
import { Aashna } from '../shared/Aashna'
import { MicError, startRecording, type Recording } from '../voice/recorder'
import { useWake, wakeActions } from '../voice/wakeStore'
import { checkSample, enrol, featuresOf, type Frame } from '../voice/wakeword'
import { wavSamples } from '../voice/wav'
import type { AashnaLook } from '../state/types'
import { Switch } from './ui'

const NEEDED = 3
const MAX_TRIES = 8

/** Settings → "Call me by name": teach Aashna her voice once, then turn hands-free on or off. */
export function WakeSetup({ t, look }: { t: T; look: AashnaLook }) {
  const wake = useWake(look)
  const [teaching, setTeaching] = useState(false)
  if (teaching) return <WakeTeach look={look} t={t} onClose={() => setTeaching(false)} />
  if (!wake.model)
    return (
      <article className="setting-card">
        <span className="setting-icon">
          <AudioLines size={28} strokeWidth={2.3} aria-hidden="true" />
        </span>
        <div>
          <p className="setting-sub">{t('wakeAbout')}</p>
          <button type="button" className="wake-btn" onClick={() => setTeaching(true)}>
            {t('wakeTeach')}
          </button>
        </div>
      </article>
    )
  return (
    <>
      <div className="share-list">
        <Switch on={wake.on} onChange={(on) => wakeActions.setOn(look, on)} label={t('wakeSwitch')} sub={t('wakeAbout')} onText={t('switchOn')} offText={t('switchOff')} />
      </div>
      <p className="voice-hint">
        {t('wakeNote')}{' '}
        <button type="button" className="inline-link" onClick={() => setTeaching(true)}>
          {t('wakeRedo')}
        </button>
      </p>
    </>
  )
}

/** Three times "Hi Aashna", each one checked; one that sounds unlike the others is asked for again. It starts
    listening as soon as it opens (the tap that opened it allows the microphone and sound). */
function WakeTeach({ t, look, onClose }: { t: T; look: AashnaLook; onClose: () => void }) {
  const [count, setCount] = useState(0)
  const [phase, setPhase] = useState<'ready' | 'listening' | 'done'>('listening')
  const [note, setNote] = useState<StringKey | null>(null)
  const samples = useRef<Frame[][]>([])
  const recording = useRef<Recording | null>(null)
  const run = useRef(0)
  const level = useRef(0)

  const listen = async (id: number, tries: number): Promise<void> => {
    const alive = () => run.current === id
    if (!alive()) return
    if (tries >= MAX_TRIES) {
      setPhase('ready')
      setNote('wakeNoHear')
      return
    }
    setPhase('listening')
    try {
      const rec = await startRecording((l) => (level.current = l), { silenceMs: 700, noSpeechMs: 6000, maxMs: 5000 })
      if (!alive()) return rec.cancel()
      recording.current = rec
      const wav = await rec.done
      recording.current = null
      if (!alive()) return
      if (!wav) {
        setPhase('ready')
        setNote('wakeNoHear')
        return
      }
      const frames = featuresOf(await wavSamples(wav))
      if (!alive()) return
      const check = checkSample(frames)
      if (check !== 'ok') {
        setNote(check === 'short' ? 'wakeShort' : 'wakeLong')
        return listen(id, tries + 1)
      }
      setNote(null)
      const next = [...samples.current, frames]
      samples.current = next
      setCount(next.length)
      if (next.length < NEEDED) return listen(id, tries + 1)
      const result = enrol(next)
      if (result.ok) {
        wakeActions.save(look, result.model)
        setPhase('done')
        return
      }
      samples.current = next.filter((_, i) => i !== result.which)
      setCount(samples.current.length)
      setNote(result.reason === 'different' ? 'wakeDifferent' : result.reason === 'long' ? 'wakeLong' : 'wakeShort')
      return listen(id, tries + 1)
    } catch (e) {
      recording.current = null
      if (!alive()) return
      setPhase('ready')
      setNote(e instanceof MicError ? (e.reason === 'denied' ? 'micBlocked' : e.reason === 'insecure' ? 'micInsecure' : 'micMissing') : 'aiError')
    }
  }

  useEffect(() => {
    void listen(++run.current, 0)
    return () => {
      run.current++
      recording.current?.cancel()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const prompt = phase === 'done' ? t('wakeDone') : count === 0 ? t('wakeSay') : count === 1 ? t('wakeAgain') : t('wakeLast')
  return (
    <section className="wake-teach" aria-live="polite">
      <Aashna mood={phase === 'listening' ? 'listening' : phase === 'done' ? 'happy' : 'idle'} size={104} level={level} label="" />
      <p className="wake-prompt">{prompt}</p>
      <div className="wake-dots" aria-hidden="true">
        {Array.from({ length: NEEDED }, (_, i) => (
          <span key={i} className={i < count ? 'on' : ''} />
        ))}
      </div>
      {note && <p className="wake-note">{t(note)}</p>}
      {!note && phase !== 'done' && <p className="wake-tip">{t('wakeNear')}</p>}
      <div className="wake-actions">
        {phase === 'ready' && (
          <button type="button" className="wake-btn" onClick={() => void listen(++run.current, 0)}>
            {t('wakeTryAgain')}
          </button>
        )}
        <button type="button" className="wake-btn ghost" onClick={onClose}>
          {phase === 'done' ? t('wakeOk') : t('cancel')}
        </button>
      </div>
    </section>
  )
}
