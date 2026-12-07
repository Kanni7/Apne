/* A short spoken sample of each character for Settings. Each picture has its own voice, so there is no voice to
   pick: tapping a picture lets her hear the one that comes with it. On Premium that is the character's own Sarvam
   voice; on Free the phone's own voice (a man's for Beta and Karan), which costs nothing. */
import { useEffect, useRef, useState } from 'react'
import { LOOK_VOICE, type AashnaLook, type Lang } from '../state/types'
import { audioContext } from './audio'
import { phoneTtsAvailable, sayOnPhone, unlockPhoneVoice, voicesFor } from './phoneTts'
import { play, type Playback } from './player'
import { speakCached } from './voiceCache'

/** Plays a sample sentence in a character's voice; a new sample, or leaving the screen, stops the one before. */
export function useVoicePreview() {
  const [playing, setPlaying] = useState<AashnaLook | null>(null)
  const current = useRef<Playback | null>(null)
  const request = useRef(0)

  useEffect(
    () => () => {
      request.current++
      current.current?.stop()
    },
    [],
  )

  const preview = async (look: AashnaLook, text: string, lang: Lang, premium: boolean) => {
    audioContext() // still inside the tap, so the browser allows sound
    current.current?.stop()
    if (!premium) unlockPhoneVoice()
    const id = ++request.current
    current.current = null
    setPlaying(look)
    try {
      const pb = premium ? await play(await speakCached(text, lang, LOOK_VOICE[look]), () => {}) : await sayOnPhone(text, lang, () => {}, look)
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
