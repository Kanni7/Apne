/* Groq's OpenAI-compatible chat API with a JSON answer. Strict JSON-schema output first; if the chosen model does
   not support it, plain JSON mode. Groq's free tier limits tokens per minute per model, so when the main model is
   busy (429) the same request goes to a smaller model with its own limit. */
import type { Lang } from './languages.js'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const WHISPER_URL = 'https://api.groq.com/openai/v1/audio/transcriptions'
export const GROQ_MODEL = () => process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b'
const FALLBACK_MODEL = () => process.env.GROQ_FALLBACK_MODEL?.trim() || 'openai/gpt-oss-20b'

export class GroqError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Keep the model's private "thinking" short: replies must start within a second. */
function reasoningFor(model: string): Record<string, string> {
  if (model.startsWith('openai/gpt-oss')) return { reasoning_effort: 'low' }
  if (model.startsWith('qwen/')) return { reasoning_effort: 'none' }
  return {}
}

type Message = { role: 'system' | 'user' | 'assistant'; content: string }

async function call(key: string, model: string, messages: Message[], responseFormat: object, maxTokens: number, timeoutMs: number): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.6,
      max_completion_tokens: maxTokens,
      ...reasoningFor(model),
      response_format: responseFormat,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string }; choices?: { message?: { content?: string } }[] }
  if (!res.ok) throw new GroqError(res.status, body.error?.message ?? `HTTP ${res.status}`)
  const content = body.choices?.[0]?.message?.content
  if (!content) throw new GroqError(502, 'Groq returned an empty answer')
  return content
}

async function callJson(key: string, model: string, messages: Message[], schema: object, maxTokens: number, timeoutMs: number): Promise<string> {
  try {
    return await call(key, model, messages, { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } }, maxTokens, timeoutMs)
  } catch (e) {
    if (!(e instanceof GroqError) || e.status !== 400) throw e
    return call(key, model, messages, { type: 'json_object' }, maxTokens, timeoutMs)
  }
}

/** timeoutMs: replies to her must start fast (20 s); the notes of a whole doctor's visit may take longer. */
export async function chatJson(key: string, messages: Message[], schema: object, maxTokens = 700, timeoutMs = 20_000): Promise<unknown> {
  let content: string
  try {
    content = await callJson(key, GROQ_MODEL(), messages, schema, maxTokens, timeoutMs)
  } catch (e) {
    if (!(e instanceof GroqError) || e.status !== 429 || FALLBACK_MODEL() === GROQ_MODEL()) throw e
    content = await callJson(key, FALLBACK_MODEL(), messages, schema, maxTokens, timeoutMs)
  }
  try {
    return JSON.parse(content)
  } catch {
    throw new GroqError(502, 'Groq returned invalid JSON')
  }
}

/** Free speech-to-text on Groq's free tier (about 8 hours of audio a day for the whole app). `prompt` carries the
    names it should expect (family, medicines), which keeps their spelling right. */
export async function whisper(key: string, audio: File, lang: Lang, prompt: string): Promise<string> {
  const form = new FormData()
  form.append('file', audio)
  form.append('model', process.env.GROQ_STT_MODEL?.trim() || 'whisper-large-v3-turbo')
  form.append('language', lang)
  form.append('response_format', 'json')
  form.append('temperature', '0')
  if (prompt) form.append('prompt', prompt.slice(0, 400))
  const res = await fetch(WHISPER_URL, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(15_000) })
  const body = (await res.json().catch(() => ({}))) as { text?: string; error?: { message?: string } }
  if (!res.ok) throw new GroqError(res.status, body.error?.message ?? `HTTP ${res.status}`)
  return (body.text ?? '').trim()
}
