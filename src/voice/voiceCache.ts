/* Premium voice, paid once per sentence: every sentence Aashna says in a Sarvam voice is kept on the phone, so
   the Help line, greetings, voice samples and (from phase 5) medicine reminders cost money only the first time. */
import type { Lang, VoiceId } from '../../api/_lib/contract'
import { speak } from './client'

const CACHE = 'aashna-voice-v1'
const MAX_ENTRIES = 400

async function keyFor(voice: VoiceId, lang: Lang, text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${voice}|${lang}|${text}`))
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${location.origin}/__aashna-voice/${voice}/${lang}/${hex}.mp3`
}

/* The same sentence asked for twice at once (a double tap, a slow network) shares one paid request. */
const inFlight = new Map<string, Promise<ArrayBuffer>>()

export async function speakCached(text: string, lang: Lang, voice: VoiceId): Promise<ArrayBuffer> {
  if (typeof caches === 'undefined' || !crypto.subtle) return speak(text, lang, voice)
  const key = await keyFor(voice, lang, text)
  const cache = await caches.open(CACHE)
  const hit = await cache.match(key)
  if (hit) return hit.arrayBuffer()
  let pending = inFlight.get(key)
  if (!pending) {
    pending = speak(text, lang, voice).then(async (audio) => {
      try {
        await cache.put(key, new Response(audio.slice(0), { headers: { 'content-type': 'audio/mpeg' } }))
        const keys = await cache.keys()
        for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) await cache.delete(old)
      } catch {
        /* storage full or blocked: still play it */
      }
      return audio
    })
    inFlight.set(key, pending)
    void pending.finally(() => inFlight.delete(key)).catch(() => {})
  }
  // Each caller gets its own copy: playing audio consumes the buffer it is given.
  return (await pending).slice(0)
}
