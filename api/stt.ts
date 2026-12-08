/* POST /api/stt — multipart form: audio (file), lang (a code from api/_lib/languages.ts), keyterms (JSON array of names to listen for),
   engine (sarvam | whisper), mode (talk | visit: a piece of a recorded doctor's visit). Returns what was said.
   The audio is not stored. */
import type { SttEngine, SttResponse } from './_lib/contract.js'
import { GroqError, whisper } from './_lib/groq.js'
import { isLang, LANGUAGES } from './_lib/languages.js'
import { fail, json, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'
import { cleanAudio, transcribe } from './_lib/sarvam.js'

const MAX_BYTES = 3_000_000
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return methodNotAllowed()
    const limited = rateLimited(request, 'stt', 30)
    if (limited) return limited

    let form: FormData
    try {
      form = await request.formData()
    } catch {
      return fail('bad_request', 'Expected a multipart form.', 400)
    }
    const audio = form.get('audio')
    const lang = String(form.get('lang') ?? '')
    if (!(audio instanceof Blob) || audio.size === 0) return fail('bad_request', 'No audio.', 400)
    if (audio.size > MAX_BYTES) return fail('bad_request', 'Recording too long.', 413)
    if (!isLang(lang)) return fail('bad_request', 'Unknown language.', 400)
    let keyterms: string[] = []
    try {
      const raw = JSON.parse(String(form.get('keyterms') ?? '[]'))
      if (Array.isArray(raw)) keyterms = raw.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
    } catch {
      /* keyterms are optional */
    }

    const engine: SttEngine = form.get('engine') === 'whisper' ? 'whisper' : 'sarvam'
    // Whisper (the free plan) only gets the free languages; the others are Premium's, heard by Sarvam.
    if (engine === 'whisper' && LANGUAGES[lang].premiumOnly) return fail('bad_request', 'That language needs Premium.', 400)
    const key = requireEnv(engine === 'whisper' ? 'GROQ_API_KEY' : 'SARVAM_API_KEY')
    if (key instanceof Response) return key

    const t0 = Date.now()
    try {
      if (engine === 'whisper') {
        const hint = form.get('mode') === 'visit' ? LANGUAGES[lang].visitHint : LANGUAGES[lang].whisperHint
        const text = await whisper(key, cleanAudio(audio), lang, `${keyterms.join(', ')}. ${hint}`)
        return json({ text, language: null, ms: Date.now() - t0 } satisfies SttResponse)
      }
      const r = await transcribe(key, audio, lang, keyterms)
      return json({ text: r.text.trim(), language: r.language, ms: Date.now() - t0 } satisfies SttResponse)
    } catch (e) {
      if (e instanceof GroqError) {
        if (e.status === 429) return fail('rate_limit', 'Speech service is busy.', 429)
        console.error('[stt] Groq Whisper failed:', e.status, e.message)
        return fail('upstream', 'Speech recognition failed.', 502)
      }
      const status = (e as { statusCode?: number }).statusCode
      if (status === 429) return fail('rate_limit', 'Speech service is busy.', 429)
      console.error('[stt] Sarvam failed:', status ?? '', (e as Error).message, JSON.stringify((e as { body?: unknown }).body ?? '').slice(0, 300))
      return fail('upstream', 'Speech recognition failed.', 502)
    }
  },
}
