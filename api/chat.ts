/* POST /api/chat — JSON ChatRequest. Aashna's reply (to be spoken) and, when asked for, one action for the app.
   Nothing is stored; the conversation history lives on the parent's phone and is sent back each turn. */
import type { ChatRequest, ChatResponse, Lang } from './_lib/contract.js'
import { chatJson, GroqError } from './_lib/groq.js'
import { fail, json, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'
import { buildSystemPrompt, RESPONSE_SCHEMA, tidyReply, toAction } from './_lib/prompt.js'

const LANGS: Lang[] = ['en', 'hi', 'ta']

function valid(b: unknown): b is ChatRequest {
  const r = b as ChatRequest
  return (
    !!r &&
    typeof r.text === 'string' &&
    r.text.trim().length > 0 &&
    r.text.length <= 1000 &&
    LANGS.includes(r.lang) &&
    Array.isArray(r.history) &&
    !!r.context &&
    Array.isArray(r.context.medicines) &&
    Array.isArray(r.context.contacts)
  )
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return methodNotAllowed()
    const limited = rateLimited(request, 'chat', 30)
    if (limited) return limited
    const key = requireEnv('GROQ_API_KEY')
    if (key instanceof Response) return key

    const body = await request.json().catch(() => null)
    if (!valid(body)) return fail('bad_request', 'Invalid chat request.', 400)

    const history = body.history
      .slice(-8)
      .filter((t) => (t.role === 'user' || t.role === 'assistant') && typeof t.text === 'string')
      .map((t) => ({ role: t.role, content: t.text.slice(0, 600) }))

    const t0 = Date.now()
    try {
      const out = (await chatJson(key, [{ role: 'system', content: buildSystemPrompt(body.lang, body.context) }, ...history, { role: 'user', content: body.text }], RESPONSE_SCHEMA)) as {
        reply?: unknown
        action?: unknown
      }
      const reply = typeof out.reply === 'string' ? tidyReply(out.reply) : ''
      if (!reply) return fail('upstream', 'Empty reply.', 502)
      return json({ reply, action: toAction(out.action, body.context), ms: Date.now() - t0 } satisfies ChatResponse)
    } catch (e) {
      if (e instanceof GroqError && e.status === 429) return fail('rate_limit', 'The assistant is busy. Please wait a minute.', 429)
      console.error('[chat] Groq failed:', e instanceof GroqError ? e.status : '', (e as Error).message)
      return fail('upstream', 'The assistant could not answer.', 502)
    }
  },
}
