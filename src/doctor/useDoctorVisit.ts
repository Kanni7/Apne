/* Doctor Mode on the parent's phone: Aashna tells the doctor the visit is being recorded, records it (writing it down
   as it goes), and when it ends ("Doctor mode off" or Stop) writes the notes, sends them to the family and reads
   them to her. It lives in ElderApp, not in the Doctor screen, so nothing can lose a visit half way. */
import { useEffect, useRef, useState } from 'react'
import { loc, translate, type StringKey } from '../i18n'
import { actions, getState } from '../state/store'
import { manOf, type Consultation } from '../state/types'
import { audioContext } from '../voice/audio'
import { keytermsFor } from '../voice/context'
import { unlockPhoneVoice } from '../voice/phoneTts'
import type { Playback } from '../voice/player'
import { errorKey, voiceOut } from '../voice/useConversation'
import { shareRecording } from '../sync/sync'
import { saveVisitAudio } from './audioStore'
import { askForNotes, buildConsultation, newVisitId } from './notes'
import { MAX_VISIT_MS, startVisit, type VisitSession } from './session'
import { sentences, type Piece } from './text'

export type VisitPhase = 'idle' | 'starting' | 'recording' | 'writing' | 'done' | 'error'

export interface VisitUi {
  phase: VisitPhase
  startedAt: number | null
  /** written down so far */
  pieces: Piece[]
  /** some piece could not be written down */
  trouble: boolean
  error: StringKey | null
  /** the visit just saved */
  visitId: string | null
}

const IDLE: VisitUi = { phase: 'idle', startedAt: null, pieces: [], trouble: false, error: null, visitId: null }

/** What Aashna says to her about a visit: the notes in her language, or why there are none. */
export function notesForHer(c: Consultation): string {
  const { settings } = getState()
  const lang = settings.elderLang
  const t = (k: StringKey) => translate(lang, k, undefined, !!manOf(settings.avatar))
  return c.summary.forHer?.[lang] ?? (c.notesFailed ? t('doctorNotesLater') : c.summary.simple)
}

export function useDoctorVisit() {
  const [ui, setUi] = useState<VisitUi>(IDLE)
  const level = useRef(0)
  const run = useRef(0)
  const session = useRef<VisitSession | null>(null)
  const playback = useRef<Playback | null>(null)
  const timer = useRef(0)

  const quiet = () => {
    playback.current?.stop()
    playback.current = null
  }

  const say = async (text: string, id: number) => {
    quiet()
    const lang = getState().settings.elderLang
    try {
      const pb = await voiceOut(text, lang, (l) => (level.current = l))
      if (run.current !== id) return pb?.stop()
      playback.current = pb
      await pb?.done
    } catch (e) {
      console.warn('[doctor] could not speak:', (e as Error).message)
    }
  }

  /** Start: a tap (or "Doctor mode on", which came from a tap or her call). */
  const start = async () => {
    if (session.current || ui.phase === 'starting' || ui.phase === 'recording' || ui.phase === 'writing') return
    audioContext()
    unlockPhoneVoice()
    const id = ++run.current
    setUi({ ...IDLE, phase: 'starting' })
    const state = getState()
    const lang = state.settings.elderLang
    const man = manOf(state.settings.avatar)
    await say(
      translate(lang, 'doctorAnnounce', { companion: man ? loc(man.name, lang) : 'Aashna', name: loc(state.profile.elder.addressAs, lang) }, !!man),
      id,
    )
    if (run.current !== id) return
    try {
      const s = await startVisit(lang, keytermsFor(state, lang), state.settings.premium ? 'sarvam' : 'whisper', {
        onPiece: (p) => run.current === id && setUi((u) => ({ ...u, pieces: [...u.pieces, p] })),
        onOff: () => run.current === id && void stop(),
        onTrouble: () => run.current === id && setUi((u) => ({ ...u, trouble: true })),
        onLevel: (l) => (level.current = l),
      })
      if (run.current !== id) return s.cancel()
      session.current = s
      setUi((u) => ({ ...u, phase: 'recording', startedAt: s.startedAt }))
      timer.current = window.setTimeout(() => void stop(), MAX_VISIT_MS)
    } catch (e) {
      if (run.current === id) setUi({ ...IDLE, phase: 'error', error: errorKey(e) })
    }
  }

  /** Stop: the button, "Doctor mode off", or the time limit. */
  const stop = async () => {
    const s = session.current
    if (!s) return
    session.current = null
    clearTimeout(timer.current)
    const id = run.current
    setUi((u) => ({ ...u, phase: 'writing' }))
    const rec = await s.stop()
    if (!rec.pieces.length && !rec.missed) {
      setUi({ ...IDLE, phase: 'error', error: 'doctorNothing' })
      return
    }
    const visitId = newVisitId()
    let audio: { mime: string; bytes: number } | null = null
    if (rec.audio) {
      try {
        await saveVisitAudio(visitId, rec.audio)
        audio = { mime: rec.audio.type, bytes: rec.audio.size }
      } catch (e) {
        console.warn('[doctor] could not keep the recording:', (e as Error).message)
      }
    }
    const state = getState()
    const lang = state.settings.elderLang
    const notes = await askForNotes(sentences(rec.pieces), state, lang)
    const c = buildConsultation({ id: visitId, startedAt: rec.startedAt, durationS: rec.durationS, audio, pieces: rec.pieces }, notes, state, lang)
    actions.addConsultation(c)
    // The notes reach the family with the state; the recording goes separately (it is bigger).
    if (rec.audio && audio) void shareRecording(visitId, rec.audio)
    if (run.current !== id) return
    setUi({ ...IDLE, phase: 'done', visitId })
    const man = !!manOf(state.settings.avatar)
    await say(c.notesFailed ? notesForHer(c) : `${translate(lang, 'doctorDoneVoice', undefined, man)} ${notesForHer(c)}`, id)
  }

  /** Read a visit's notes to her again. */
  const readAloud = (c: Consultation) => {
    audioContext()
    unlockPhoneVoice()
    void say(notesForHer(c), run.current)
  }

  /** Back to the start (Done, or after an error). Never stops a visit being recorded. */
  const close = () => {
    if (session.current) return
    run.current++
    quiet()
    setUi(IDLE)
  }

  useEffect(
    () => () => {
      run.current++
      clearTimeout(timer.current)
      session.current?.cancel()
      playback.current?.stop()
    },
    [],
  )

  return { ui, level, start, stop, readAloud, close, quiet }
}

export type DoctorVisit = ReturnType<typeof useDoctorVisit>
