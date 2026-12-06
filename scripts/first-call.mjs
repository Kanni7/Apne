// First calls with the project's keys: Sarvam Bulbul speaks a greeting (saved as .wav), Sarvam Saaras listens to that
// audio and writes back what it heard, and Groq answers one line as Aashna.
// Run: npm run check:keys   (keys come from .env.local and are never printed)
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs'
import { SarvamAIClient } from 'sarvamai'

const { SARVAM_API_KEY, GROQ_API_KEY } = process.env
if (!SARVAM_API_KEY || !GROQ_API_KEY) {
  console.error('Missing SARVAM_API_KEY or GROQ_API_KEY in .env.local')
  process.exit(1)
}

const sarvam = new SarvamAIClient({ apiSubscriptionKey: SARVAM_API_KEY })
const outDir = new URL('./out/', import.meta.url)
mkdirSync(outDir, { recursive: true })
const ms = (t0) => `${Math.round(performance.now() - t0)} ms`

const greetings = [
  { lang: 'hi-IN', text: 'नमस्ते कमला जी, मैं आशना हूँ। आज आपकी तबीयत कैसी है?' },
  { lang: 'ta-IN', text: 'வணக்கம் கமலா அம்மா, நான் ஆஷ்னா. இன்று உங்கள் உடல்நலம் எப்படி இருக்கிறது?' },
]

for (const { lang, text } of greetings) {
  let t0 = performance.now()
  const tts = await sarvam.textToSpeech.convert({ text, language_code: lang, model: 'bulbul:v3', speaker: 'kavya', pace: 0.9 })
  const file = new URL(`aashna-${lang}.wav`, outDir)
  writeFileSync(file, Buffer.from(tts.audios[0], 'base64'))
  console.log(`Sarvam voice (${lang}): saved scripts/out/aashna-${lang}.wav in ${ms(t0)}`)

  t0 = performance.now()
  const stt = await sarvam.speechToText.transcribe({ file: createReadStream(file), model: 'saaras:v4', mode: 'codemix', language_code: 'unknown' })
  console.log(`Sarvam listening:   heard "${stt.transcript}" (language ${stt.language_code}) in ${ms(t0)}\n`)
}

const t0 = performance.now()
const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: { Authorization: `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'openai/gpt-oss-120b',
    reasoning_effort: 'low',
    messages: [
      { role: 'system', content: 'You are Aashna, a warm and respectful companion for elderly people in India. Reply in Hindi in one or two short sentences. Always use aap, never tum.' },
      { role: 'user', content: 'आज थोड़ा अकेला लग रहा है।' },
    ],
  }),
})
const body = await res.json()
if (!res.ok) {
  console.error(`Groq error ${res.status}: ${body.error?.message ?? 'unknown'}`)
  process.exit(1)
}
console.log(`Groq (${body.model}) replied in ${ms(t0)}:\n  ${body.choices[0].message.content.trim()}`)
