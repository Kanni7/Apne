/* Which services a turn uses. Free: Chrome's own speech recognition and the phone's own voice, with Groq Whisper
   (free tier) when the browser cannot listen. Premium: Sarvam for listening and for Aashna's voice, always.
   Groq writes the replies in both. */
import type { SttEngine } from '../../api/_lib/contract'
import type { AppState } from '../state/types'

export type ListenWith = 'browser' | SttEngine
export type SpeakWith = 'phone' | 'sarvam'

export function engines(settings: AppState['settings'], browserCanListen: boolean): { listen: ListenWith; speak: SpeakWith } {
  if (settings.premium) return { listen: 'sarvam', speak: 'sarvam' }
  return { listen: browserCanListen ? 'browser' : 'whisper', speak: 'phone' }
}
