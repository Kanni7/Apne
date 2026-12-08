/* Sarvam's voices cannot read Urdu, Kashmiri or Sindhi letters (Perso-Arabic) or Santali's (Ol Chiki). So before
   one of them is spoken, the text is rewritten, sound for sound, in Devanagari, which the Hindi voice reads: spoken
   Urdu and Hindi are nearly the same, and the others come out with a Hindi accent. Only what is spoken changes; the
   screen keeps her own script. Groq's free tier does the rewriting. */
import { chatJson } from './groq.js'
import { language, scriptOf, type Lang, type ScriptLang } from './languages.js'

const SCHEMA = {
  type: 'object',
  properties: { say: { type: 'string' } },
  required: ['say'],
  additionalProperties: false,
}

const DEVANAGARI = /[ऀ-ॿ]/gu
const LETTER = /\p{L}/gu

/** Recently rewritten lines (the companion's fixed lines come back often). Per server instance, so best effort. */
const recent = new Map<string, string>()
const KEEP = 300

/** Whether the language's text must be rewritten before Sarvam can speak it. */
export function needsRewrite(lang: Lang): lang is ScriptLang {
  return language(lang).voice?.rewrite === 'Devanagari'
}

/** The text in Devanagari letters, the way it sounds. Throws if the model's answer is not clean Devanagari. */
export async function rewriteForVoice(groqKey: string, text: string, lang: ScriptLang): Promise<string> {
  const id = `${lang}:${text}`
  const kept = recent.get(id)
  if (kept) return kept
  const from = `${language(lang).english} (${scriptOf(lang).name})`
  const system =
    `Rewrite the user's ${from} text in Devanagari letters exactly as it is pronounced, so that a Hindi voice reading the ` +
    'Devanagari says it the way a native speaker would. This is transliteration, never translation: keep every word ' +
    'and its order. Leave English words in Latin letters, and numbers as digits. Answer JSON {"say": the Devanagari text}.'
  const out = (await chatJson(groqKey, [{ role: 'system', content: system }, { role: 'user', content: text }], SCHEMA, 900, 8000)) as { say?: unknown }
  const say = typeof out.say === 'string' ? out.say.trim() : ''
  const letters = (say.match(LETTER) ?? []).length
  const deva = (say.match(DEVANAGARI) ?? []).length
  if (!say || say.length > text.length * 3 + 40 || letters === 0 || deva / letters < 0.6) throw new Error(`no clean Devanagari for ${lang}`)
  if (recent.size >= KEEP) recent.delete(recent.keys().next().value!)
  recent.set(id, say)
  return say
}
