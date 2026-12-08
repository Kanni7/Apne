/* Browser side of /api/stt, /api/chat and /api/tts. The API keys never leave the server. */
import type { ApiError, ChatRequest, ChatResponse, Lang, SpellRequest, SpellResponse, SttEngine, SttResponse, VisitRequest, VisitResponse, VoiceId } from '../../api/_lib/contract'

export class ApiFailure extends Error {
  kind: ApiError['kind'] | 'network'
  constructor(kind: ApiFailure['kind'], message?: string) {
    super(message ?? kind)
    this.kind = kind
  }
}

async function post(path: string, body: BodyInit, headers?: HeadersInit, timeoutMs = 25_000): Promise<Response> {
  let res: Response
  try {
    res = await fetch(path, { method: 'POST', body, headers, signal: AbortSignal.timeout(timeoutMs) })
  } catch {
    throw new ApiFailure('network')
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as ApiError | null
    throw new ApiFailure(err?.kind ?? 'upstream', err?.error)
  }
  return res
}

const EXT: Record<string, string> = { webm: 'webm', mp4: 'm4a', ogg: 'ogg', wav: 'wav', mpeg: 'mp3' }

/** mode 'visit': a piece of a doctor's visit rather than her talking to Aashna (steers Whisper differently). */
export async function transcribe(audio: Blob, lang: Lang, keyterms: string[], engine: SttEngine, mode: 'talk' | 'visit' = 'talk'): Promise<SttResponse> {
  const form = new FormData()
  const ext = Object.entries(EXT).find(([k]) => audio.type.includes(k))?.[1] ?? 'webm'
  form.append('audio', audio, `speech.${ext}`)
  form.append('lang', lang)
  form.append('keyterms', JSON.stringify(keyterms))
  form.append('engine', engine)
  form.append('mode', mode)
  return (await post('/api/stt', form)).json()
}

export async function chat(request: ChatRequest): Promise<ChatResponse> {
  return (await post('/api/chat', JSON.stringify(request), { 'content-type': 'application/json' })).json()
}

/** The notes of a recorded doctor's visit. A long visit takes the model a while. */
export async function visitNotes(request: VisitRequest): Promise<VisitResponse> {
  return (await post('/api/visit', JSON.stringify(request), { 'content-type': 'application/json' }, 90_000)).json()
}

export async function speak(text: string, lang: Lang, voice: VoiceId, pace?: number): Promise<ArrayBuffer> {
  return (await post('/api/tts', JSON.stringify({ text, lang, voice, pace }), { 'content-type': 'application/json' })).arrayBuffer()
}

export async function spell(lang: SpellRequest['lang'], words: string[], timeoutMs: number): Promise<SpellResponse> {
  return (await post('/api/spell', JSON.stringify({ lang, words }), { 'content-type': 'application/json' }, timeoutMs)).json()
}
