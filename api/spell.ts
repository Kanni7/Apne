/* POST /api/spell — JSON SpellRequest. English words (mostly medicine brand names) written in Devanagari or Tamil
   letters the way they are said in English, for the free plan's phone voice: a Hindi voice garbles "Shelcal" in Latin
   letters but says "शेलकैल" right. Groq's free tier; the phone asks for each word once and keeps the answer. */
import type { SpellRequest, SpellResponse } from './_lib/contract.js'
import { chatJson, GroqError } from './_lib/groq.js'
import { fail, json, methodNotAllowed, rateLimited, requireEnv } from './_lib/http.js'

const SCRIPTS = {
  hi: {
    name: 'Devanagari (as used for Hindi)',
    letters: /^[ऀ-ॿ‌‍ ]+$/,
    examples: 'Shelcal → शेलकैल, Metformin → मेटफ़ॉर्मिन, Atorvastatin → एटोरवास्टैटिन, BP → बीपी, sugar → शुगर',
  },
  ta: {
    name: 'Tamil',
    letters: /^[஀-௿‌‍ ]+$/,
    examples: 'Shelcal → ஷெல்கால், Metformin → மெட்ஃபார்மின், Atorvastatin → அட்டோர்வாஸ்டாட்டின், BP → பிபி, sugar → சுகர்',
  },
} as const

const WORD = /^[A-Za-z][A-Za-z'-]{0,39}$/
const MAX_WORDS = 20

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: { type: 'object', properties: { word: { type: 'string' }, say: { type: 'string' } }, required: ['word', 'say'], additionalProperties: false },
    },
  },
  required: ['items'],
  additionalProperties: false,
}

function valid(b: unknown): b is SpellRequest {
  const r = b as SpellRequest
  return !!r && (r.lang === 'hi' || r.lang === 'ta') && Array.isArray(r.words) && r.words.length > 0 && r.words.length <= MAX_WORDS && r.words.every((w) => typeof w === 'string' && WORD.test(w))
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return methodNotAllowed()
    const limited = rateLimited(request, 'spell', 20)
    if (limited) return limited
    const key = requireEnv('GROQ_API_KEY')
    if (key instanceof Response) return key

    const body = await request.json().catch(() => null)
    if (!valid(body)) return fail('bad_request', 'Invalid spelling request.', 400)
    const script = SCRIPTS[body.lang]

    const system =
      `Write each English word in ${script.name} letters exactly as an Indian says it in English. This is transliteration, never ` +
      `translation: keep the English sounds. Most words are medicine brand names. Spell abbreviations as English letter names. ` +
      `Examples: ${script.examples}. Answer JSON {"items":[{"word": the word as given, "say": its spelling}]}, one item per word.`
    try {
      const out = (await chatJson(key, [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(body.words) }], SCHEMA, 900)) as {
        items?: { word?: unknown; say?: unknown }[]
      }
      const wanted = new Set(body.words.map((w) => w.toLowerCase()))
      const spelled: Record<string, string> = {}
      for (const item of Array.isArray(out.items) ? out.items : []) {
        if (typeof item.word !== 'string' || typeof item.say !== 'string') continue
        const word = item.word.trim().toLowerCase()
        const say = item.say.trim().replace(/\s+/g, ' ')
        // Only a clean spelling in the right script: anything else is left for the voice to read as it is.
        if (wanted.has(word) && say.length <= 60 && script.letters.test(say)) spelled[word] = say
      }
      return json({ spelled } satisfies SpellResponse)
    } catch (e) {
      if (e instanceof GroqError && e.status === 429) return fail('rate_limit', 'Busy. Please wait a minute.', 429)
      console.error('[spell] Groq failed:', e instanceof GroqError ? e.status : '', (e as Error).message)
      return fail('upstream', 'Could not spell the words.', 502)
    }
  },
}
