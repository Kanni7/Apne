/* POST /api/stt — multipart form: audio (file), lang (en|hi|ta), keyterms (JSON array of names to listen for),
   engine (sarvam | whisper), mode (talk | visit: a piece of a recorded doctor's visit). Returns what was said.
   The audio is not stored. */
import type { Lang, SttEngine, SttResponse } from './_lib/contract.js'
import { GroqError, whisper } from './_lib/groq.js'
import { fail, json, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'
import { cleanAudio, transcribe } from './_lib/sarvam.js'

const MAX_BYTES = 3_000_000
const LANGS: Lang[] = ['en', 'hi', 'ta']

/* Whisper copies the script of its prompt. Without this, Hindi often comes back in English letters
   ("meri agli dawa"), which reads badly and slips past the emergency-word check. */
const WHISPER_STEER: Record<Lang, string> = {
  hi: 'आशना, मेरी अगली दवा कब है? प्रिया को फ़ोन लगाइए।',
  ta: 'ஆஷ்னா, என் அடுத்த மாத்திரை எப்போது? பிரியாவுக்கு போன் போடுங்கள்.',
  en: 'Aashna, when is my next medicine? Please call Priya.',
}

/* For a doctor's visit: a doctor talking in the usual Indian mix, medicine names in English letters. */
const VISIT_STEER: Record<Lang, string> = {
  hi: 'नमस्ते, बताइए क्या तकलीफ़ है? BP थोड़ा high है। Telma 40 सुबह नाश्ते के बाद एक गोली लीजिए।',
  ta: 'வணக்கம், என்ன பிரச்சனை? BP கொஞ்சம் அதிகமா இருக்கு. Telma 40 காலையில சாப்பாட்டுக்கு அப்புறம் ஒரு மாத்திரை.',
  en: 'Good morning. Your BP is a little high. Take Telma 40, one tablet after breakfast.',
}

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
    const lang = String(form.get('lang') ?? '') as Lang
    if (!(audio instanceof Blob) || audio.size === 0) return fail('bad_request', 'No audio.', 400)
    if (audio.size > MAX_BYTES) return fail('bad_request', 'Recording too long.', 413)
    if (!LANGS.includes(lang)) return fail('bad_request', 'Unknown language.', 400)
    let keyterms: string[] = []
    try {
      const raw = JSON.parse(String(form.get('keyterms') ?? '[]'))
      if (Array.isArray(raw)) keyterms = raw.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
    } catch {
      /* keyterms are optional */
    }

    const engine: SttEngine = form.get('engine') === 'whisper' ? 'whisper' : 'sarvam'
    const key = requireEnv(engine === 'whisper' ? 'GROQ_API_KEY' : 'SARVAM_API_KEY')
    if (key instanceof Response) return key

    const t0 = Date.now()
    try {
      if (engine === 'whisper') {
        const steer = form.get('mode') === 'visit' ? VISIT_STEER : WHISPER_STEER
        const text = await whisper(key, cleanAudio(audio), lang, `${keyterms.join(', ')}. ${steer[lang]}`)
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
