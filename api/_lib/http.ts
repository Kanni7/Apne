import type { ApiError } from './contract.js'

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
}

export function fail(kind: ApiError['kind'], error: string, status: number): Response {
  return json({ kind, error } satisfies ApiError, status)
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'local'
}

/* A small per-instance limiter so a shared demo link cannot be used to drain the API credits in a loop.
   Serverless instances do not share memory, so this is a speed bump, not a quota. */
const buckets = new Map<string, { count: number; reset: number }>()

export function rateLimited(request: Request, route: string, perMinute: number): Response | null {
  const key = `${route}:${clientIp(request)}`
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + 60_000 })
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k)
    return null
  }
  b.count++
  return b.count > perMinute ? fail('rate_limit', 'Too many requests. Please wait a minute.', 429) : null
}

export function methodNotAllowed(): Response {
  return fail('bad_request', 'Use POST.', 405)
}

export function requireEnv(name: 'SARVAM_API_KEY' | 'GROQ_API_KEY'): string | Response {
  const v = process.env[name]?.trim()
  return v ? v : fail('config', `${name} is not set on the server.`, 500)
}
