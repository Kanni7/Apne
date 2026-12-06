/* The voices the parent can pick for Aashna, and a short spoken sample of each. The phone's own voice is free;
   Roopa, Ishita and Ritu (Sarvam) come with Premium. */
import { useEffect, useRef, useState } from 'react'
import type { StringKey } from '../i18n'
import type { AashnaVoice, Lang, Localized } from '../state/types'
import { audioContext } from './audio'
import { phoneTtsAvailable, sayOnPhone, unlockPhoneVoice, voicesFor } from './phoneTts'
import { play, type Playback } from './player'
import { speakCached } from './voiceCache'

export const VOICE_OPTIONS: { id: AashnaVoice; name: Localized; about: StringKey; plus: boolean }[] = [
  { id: 'phone', name: { en: 'Phone voice', hi: 'फ़ोन की आवाज़', ta: 'போனின் குரல்' }, about: 'voicePhoneAbout', plus: false },
  { id: 'roopa', name: { en: 'Roopa', hi: 'रूपा', ta: 'ரூபா' }, about: 'voiceRoopa', plus: true },
  { id: 'ishita', name: { en: 'Ishita', hi: 'इशिता', ta: 'இஷிதா' }, about: 'voiceIshita', plus: true },
  { id: 'ritu', name: { en: 'Ritu', hi: 'रितु', ta: 'ரிது' }, about: 'voiceRitu', plus: true },
]

/** Plays a sample sentence in a voice; a new sample, or leaving the screen, stops the one before. */
export function useVoicePreview() {
  const [playing, setPlaying] = useState<AashnaVoice | null>(null)
  const current = useRef<Playback | null>(null)
  const request = useRef(0)

  useEffect(
    () => () => {
      request.current++
      current.current?.stop()
    },
    [],
  )

  const preview = async (voice: AashnaVoice, text: string, lang: Lang) => {
    audioContext() // still inside the tap, so the browser allows sound
    current.current?.stop()
    if (voice === 'phone') unlockPhoneVoice()
    const id = ++request.current
    current.current = null
    setPlaying(voice)
    try {
      const pb = voice === 'phone' ? await sayOnPhone(text, lang, () => {}) : await play(await speakCached(text, lang, voice), () => {})
      if (request.current !== id) return pb.stop()
      current.current = pb
      await pb.done
    } catch (e) {
      console.warn('[voice preview]', (e as Error).message)
    }
    if (request.current === id) setPlaying(null)
  }

  return { playing, preview }
}

/** False when the phone has no voice installed for this language (Tamil sometimes needs a download). */
export function usePhoneHasVoice(lang: Lang): boolean {
  const [has, setHas] = useState(true)
  useEffect(() => {
    let alive = true
    void voicesFor(lang).then((voices) => {
      // A browser that lists no voices at all has not told us yet; that is not "nothing installed".
      if (alive) setHas(voices.length > 0 || !phoneTtsAvailable() || speechSynthesis.getVoices().length === 0)
    })
    return () => {
      alive = false
    }
  }, [lang])
  return has
}
