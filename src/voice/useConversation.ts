/* One conversation with Aashna: tap → listen → understand → think (Groq) → speak → act. Which services listen and
   speak depends on the plan (see engines.ts): free uses the browser and the phone, Premium uses Sarvam.
   Tapping her while she listens means "I'm done"; tapping while she speaks interrupts her and listens again.
   A turn can also start hands-free, with "Hi Aashna" (see wake.ts): then her recorded words go to Groq Whisper
   (Free) or Sarvam (Premium), and Aashna answers only if her name is really in them.
   Emergency words trigger Help at once, without waiting for the AI. */
import { useEffect, useRef, useState } from 'react'
import type { Action, ChatTurn, Screen } from '../../api/_lib/contract'
import { translate, type StringKey } from '../i18n'
import { actions, getState } from '../state/store'
import { LOOK_VOICE, manOf, type Lang } from '../state/types'
import { audioContext } from './audio'
import { BrowserSttUnavailable, browserSttUsable, listenInBrowser } from './browserStt'
import { ApiFailure, chat, transcribe } from './client'
import { buildChatContext, keytermsFor, slotToMark } from './context'
import { soundsLikeEmergency } from './emergency'
import { engines } from './engines'
import { PhoneVoiceError, phoneTtsAvailable, sayOnPhone, unlockPhoneVoice } from './phoneTts'
import { play, type Playback } from './player'
import { callsCompanion } from './name'
import { MicError, startRecording, type Recording } from './recorder'
import { forPhoneVoice } from './sayEnglish'
import { speakCached } from './voiceCache'

export type TalkPhase = 'idle' | 'listening' | 'thinking' | 'speaking'

export interface Talk {
  phase: TalkPhase
  /** what she said (while listening on the free plan, the words so far) */
  heard: string | null
  /** what Aashna answered */
  reply: string | null
  error: StringKey | null
  /** why she could not hear Aashna's answer (no phone voice for the language, or none that works) */
  quiet?: StringKey
}

export interface ConversationHandlers {
  onSos(): void
  onOpen(screen: Screen): void
  onCall(contactId: string): void
  /** "Doctor mode on" / "off": start or stop recording a doctor's visit. */
  onDoctorMode(on: boolean): void
}

const IDLE: Talk = { phase: 'idle', heard: null, reply: null, error: null }
const HISTORY_TURNS = 8

export function errorKey(e: unknown): StringKey {
  if (e instanceof MicError) return e.reason === 'denied' ? 'micBlocked' : e.reason === 'insecure' ? 'micInsecure' : 'micMissing'
  if (e instanceof ApiFailure) return e.kind === 'rate_limit' ? 'busyError' : e.kind === 'network' ? 'netError' : 'aiError'
  // The browser's recogniser refused for good: the next tap records and uses Whisper instead.
  if (e instanceof BrowserSttUnavailable) return 'didntHear'
  if (e instanceof TypeError && e.message === 'offline') return 'netError'
  return 'aiError'
}

/** Speak a sentence: Premium in the character's own Sarvam voice, Free in the phone's own voice. If the Sarvam voice cannot be
    reached at all, the phone's voice says it rather than leaving her with silence. The phone's Hindi and Tamil
    voices get medicine names spelled in their own letters, so they say them as English words (sayEnglish.ts). */
export async function voiceOut(text: string, lang: Lang, onLevel: (l: number) => void): Promise<Playback | null> {
  const { settings } = getState()
  if (engines(settings, false).speak === 'sarvam') {
    try {
      return await play(await speakCached(text, lang, LOOK_VOICE[settings.avatar]), onLevel)
    } catch (e) {
      console.warn('[aashna] Sarvam voice failed, using the phone voice:', (e as Error).message)
    }
  }
  return phoneTtsAvailable() ? sayOnPhone(await forPhoneVoice(text, lang), lang, onLevel, settings.avatar) : null
}

export function useConversation(handlers: ConversationHandlers) {
  const [talk, setTalk] = useState<Talk>(IDLE)
  const level = useRef(0)
  const turn = useRef(0)
  const phase = useRef<TalkPhase>('idle')
  const listener = useRef<{ stop(): void; cancel(): void } | null>(null)
  const playback = useRef<Playback | null>(null)
  const history = useRef<ChatTurn[]>([])
  const h = useRef(handlers)
  useEffect(() => {
    h.current = handlers
  })

  const show = (id: number, next: Talk) => {
    if (turn.current !== id) return false
    phase.current = next.phase
    setTalk(next)
    return true
  }

  const stopAll = () => {
    listener.current?.cancel()
    listener.current = null
    playback.current?.stop()
    playback.current = null
    level.current = 0
  }

  /** Things that change what she sees right away; calls and screen changes wait until Aashna has finished speaking. */
  const actNow = (a: Action | null): Lang | null => {
    if (!a) return null
    if (a.type === 'sos') h.current.onSos()
    if (a.type === 'mark_taken') {
      const slot = slotToMark(getState(), a.medicineId, new Date())
      if (slot) actions.markDoseTaken(a.medicineId, slot)
    }
    if (a.type === 'set_language') {
      actions.setElderLang(a.lang) // refused for a Premium-only language on the free plan
      return getState().settings.elderLang === a.lang ? a.lang : null
    }
    return null
  }

  const actAfter = (a: Action | null) => {
    if (a?.type === 'open') h.current.onOpen(a.screen)
    if (a?.type === 'call') h.current.onCall(a.contactId)
    if (a?.type === 'doctor_mode') h.current.onDoctorMode(a.on)
  }

  async function run(id: number, call?: Recording) {
    const live = () => turn.current === id
    const failWith = (e: unknown, heard: string | null = null) => {
      if (!(e instanceof MicError) && !(e instanceof ApiFailure)) console.error('[aashna]', e)
      stopAll()
      show(id, { phase: 'idle', heard, reply: null, error: errorKey(e) })
    }

    // 1. Listen, and 2. understand.
    show(id, { phase: 'listening', heard: null, reply: null, error: null })
    const state = getState()
    const lang = state.settings.elderLang
    const setLevel = (l: number) => {
      level.current = l
    }
    const { listen } = engines(state.settings, browserSttUsable())
    let heard: string | null
    try {
      if (call) {
        // Hands-free: she called "Hi Aashna"; the recording of her call and her words is already running.
        listener.current = call
        const audio = await call.done
        if (listener.current === call) listener.current = null
        if (!live()) return
        // She called and then said nothing: Aashna goes quiet again, without a fuss.
        if (!audio) return void show(id, IDLE)
        show(id, { phase: 'thinking', heard: null, reply: null, error: null })
        heard = (await transcribe(audio, lang, keytermsFor(state, lang), state.settings.premium ? 'sarvam' : 'whisper')).text
        if (!live()) return
        // Her name is not in it: the TV or another voice only sounded like her call. Say nothing.
        if (!heard || !callsCompanion(heard, state.settings.avatar)) {
          console.info('[aashna] that was not her name:', heard)
          return void show(id, IDLE)
        }
      } else if (listen === 'browser') {
        const l = listenInBrowser(lang, (words) => show(id, { phase: 'listening', heard: words || null, reply: null, error: null }), setLevel)
        listener.current = l
        heard = await l.done
        if (listener.current === l) listener.current = null
        if (!live()) return
      } else {
        const rec = await startRecording(setLevel)
        if (!live()) return rec.cancel()
        listener.current = rec
        const audio = await rec.done
        if (listener.current === rec) listener.current = null
        if (!live()) return
        if (!audio) return void show(id, { ...IDLE, error: 'didntHear' })
        show(id, { phase: 'thinking', heard: null, reply: null, error: null })
        heard = (await transcribe(audio, lang, keytermsFor(state, lang), listen)).text
        if (!live()) return
      }
    } catch (e) {
      return live() ? failWith(e) : undefined
    }
    if (!heard) return void show(id, { ...IDLE, error: 'didntHear' })
    show(id, { phase: 'thinking', heard, reply: null, error: null })

    // 3. Think. Emergency words skip the AI entirely.
    let reply: string
    let action: Action | null
    if (soundsLikeEmergency(heard, lang)) {
      action = { type: 'sos' }
      reply = translate(lang, 'sosVoice', undefined, !!manOf(state.settings.avatar))
    } else {
      try {
        const res = await chat({ text: heard, lang, history: history.current, context: buildChatContext(state, lang, new Date()) })
        reply = res.reply
        action = res.action
      } catch (e) {
        return live() ? failWith(e, heard) : undefined
      }
      if (!live()) return
    }
    history.current = [...history.current, { role: 'user' as const, text: heard }, { role: 'assistant' as const, text: reply }].slice(-HISTORY_TURNS)
    const speakLang = actNow(action) ?? lang
    actions.logChat()
    show(id, { phase: 'thinking', heard, reply, error: null })

    // 4. Speak. If the voice fails she can still read the answer (and is told why), and the action still happens.
    let quiet: StringKey | undefined
    try {
      const pb = await voiceOut(reply, speakLang, setLevel)
      if (!live()) return pb?.stop()
      if (pb) {
        playback.current = pb
        show(id, { phase: 'speaking', heard, reply, error: null })
        await pb.done
        if (playback.current === pb) playback.current = null
      }
    } catch (e) {
      if (!live()) return
      console.warn('[aashna] could not speak:', (e as Error).message)
      if (e instanceof PhoneVoiceError) quiet = e.reason === 'missing' ? 'phoneVoiceMissing' : 'voiceFailed'
    }
    if (!live()) return
    show(id, { phase: 'idle', heard, reply, error: null, quiet })
    actAfter(action)
  }

  /** Her tap on Aashna. Stays synchronous until the sound is unlocked, because browsers allow sound only in a tap. */
  const press = () => {
    audioContext()
    if (phase.current === 'listening') return listener.current?.stop()
    if (phase.current === 'thinking') return
    stopAll()
    unlockPhoneVoice()
    void run(++turn.current)
  }

  /** She called "Hi Aashna": answer her, from the recording the listener started. */
  const answer = (call: Recording) => {
    if (phase.current !== 'idle') return call.cancel()
    stopAll()
    void run(++turn.current, call)
  }

  /** Stop everything and forget the last exchange on screen (leaving Home, an alarm, a call). */
  const cancel = () => {
    turn.current++
    stopAll()
    phase.current = 'idle'
    setTalk(IDLE)
  }

  useEffect(
    () => () => {
      turn.current++
      stopAll()
    },
    [],
  )

  return { talk, level, press, answer, cancel }
}
