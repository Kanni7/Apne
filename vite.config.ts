import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'

/* In development, serve /api/<name> from api/<name>.ts exactly as Vercel will in production (a default export with a
   web-standard fetch handler), so `npm run dev` is all you need locally. */
function apiFunctions(): Plugin {
  return {
    name: 'apne-api-functions',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const name = url.pathname.match(/^\/api\/([a-z-]+)\/?$/)?.[1]
        if (!name) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`)
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const headers = new Headers()
          for (const h of ['content-type', 'accept', 'x-forwarded-for']) {
            const v = req.headers[h]
            if (typeof v === 'string') headers.set(h, v)
          }
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && chunks.length > 0
          const request = new Request(url, { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined })
          const response: Response = await mod.default.fetch(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (e) {
          if (e instanceof Error) server.ssrFixStacktrace(e)
          console.error(`[api/${name}]`, e)
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ kind: 'upstream', error: 'Server function crashed (see terminal).' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Server-side keys from .env.local for the functions above. Only VITE_* variables ever reach the browser.
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) process.env[k] ??= v
  return {
    plugins: [react(), apiFunctions()],
    server: { host: true },
  }
})
