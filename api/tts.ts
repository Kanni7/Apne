/* POST /api/tts — JSON {text, lang, voice?, pace?}. Aashna's voice as MP3, via Sarvam Bulbul. */
import { DEFAULT_VOICE, VOICE_IDS, type Lang, type TtsRequest } from './_lib/contract.js'
import { fail, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'
import { speak } from './_lib/sarvam.js'

const LANGS: Lang[] = ['en', 'hi', 'ta']

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return methodNotAllowed()
    const limited = rateLimited(request, 'tts', 40)
    if (limited) return limited
    const key = requireEnv('SARVAM_API_KEY')
    if (key instanceof Response) return key

    const body = (await request.json().catch(() => null)) as TtsRequest | null
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    if (!body || !text || text.length > 1500 || !LANGS.includes(body.lang)) return fail('bad_request', 'Invalid speech request.', 400)
    const pace = typeof body.pace === 'number' ? Math.min(2, Math.max(0.5, body.pace)) : undefined
    const voice = body.voice && VOICE_IDS.includes(body.voice) ? body.voice : DEFAULT_VOICE

    try {
      const audio = await speak(key, text, body.lang, voice, pace)
      return new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } })
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode
      if (status === 429) return fail('rate_limit', 'Voice service is busy.', 429)
      console.error('[tts] Sarvam failed:', status ?? '', (e as Error).message, JSON.stringify((e as { body?: unknown }).body ?? '').slice(0, 300))
      return fail('upstream', 'Could not make the voice.', 502)
    }
  },
}
