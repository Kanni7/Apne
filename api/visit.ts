/* POST /api/visit — JSON VisitRequest: the text of a recorded doctor's visit. Returns the notes (VisitResponse).
   Nothing is stored here; the notes and the recording stay with the family. */
import type { Lang, VisitRequest, VisitResponse } from './_lib/contract.js'
import { chatJson, GroqError } from './_lib/groq.js'
import { fail, json, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'
import { buildVisitPrompt, numberedLines, tidyVisit, VISIT_SCHEMA } from './_lib/visit.js'

const LANGS: Lang[] = ['en', 'hi', 'ta']
const names = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 60)).slice(0, 30) : [])

function valid(b: unknown): b is VisitRequest {
  const r = b as VisitRequest
  return (
    !!r &&
    LANGS.includes(r.lang) &&
    typeof r.her === 'string' &&
    typeof r.name === 'string' &&
    Array.isArray(r.lines) &&
    r.lines.length > 0 &&
    r.lines.length <= 2000 &&
    r.lines.every((l) => l && typeof l.text === 'string' && typeof l.t === 'number')
  )
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return methodNotAllowed()
    const limited = rateLimited(request, 'visit', 6)
    if (limited) return limited
    const key = requireEnv('GROQ_API_KEY')
    if (key instanceof Response) return key

    const body = await request.json().catch(() => null)
    if (!valid(body)) return fail('bad_request', 'Invalid visit.', 400)
    const r: VisitRequest = { ...body, her: body.her.slice(0, 40), name: body.name.slice(0, 40), addressAs: typeof body.addressAs === 'string' ? body.addressAs.slice(0, 40) : '', medicines: names(body.medicines), doctors: names(body.doctors) }

    const { text, count } = numberedLines(r.lines)
    const t0 = Date.now()
    try {
      const out = await chatJson(key, [{ role: 'system', content: buildVisitPrompt(r, count) }, { role: 'user', content: text }], VISIT_SCHEMA, 4000, 60_000)
      return json({ ...tidyVisit(out, count, r.lines.length), ms: Date.now() - t0 } satisfies VisitResponse)
    } catch (e) {
      if (e instanceof GroqError && e.status === 429) return fail('rate_limit', 'The notes service is busy.', 429)
      console.error('[visit] Groq failed:', (e as Error).message)
      return fail('upstream', 'The notes could not be written.', 502)
    }
  },
}
