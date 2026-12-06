// Voice audition: every candidate voice for Aashna says the same lines in Hindi, Tamil and English.
// Writes MP3s and a page to scripts/out/voices/ — open index.html in a browser (no server needed).
// Run: npm run voices        (reads SARVAM_API_KEY from .env.local; the key is never printed)
import { mkdirSync, writeFileSync } from 'node:fs'
import { SarvamAIClient } from 'sarvamai'

const OUT = new URL('./out/voices/', import.meta.url)
mkdirSync(OUT, { recursive: true })
if (!process.env.SARVAM_API_KEY) throw new Error('SARVAM_API_KEY is not set (put it in .env.local)')
const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY })

const LINES = {
  hi: ['hi-IN', 'नमस्ते कमला जी! आपकी अगली दवा Telma 40 है, सुबह 8 बजे। क्या मैं प्रिया को फ़ोन लगा दूँ?'],
  ta: ['ta-IN', 'வணக்கம் கமலா அம்மா! உங்கள் அடுத்த மாத்திரை Telma 40, காலை 8 மணிக்கு. பிரியாவை அழைக்கட்டுமா?'],
  en: ['en-IN', 'Good morning, Kamala ji! Your next medicine is Telma 40, at 8 in the morning. Shall I call Priya for you?'],
}

// Female voices only: Aashna is a young woman. v3 voices speak every language in the same voice;
// v4-flash personas are tuned for one style and for Hindi/English (no female Tamil persona yet), but can read Tamil.
const VOICES = [
  ...['kavya', 'ritu', 'priya', 'neha', 'pooja', 'simran', 'ishita', 'shreya', 'roopa', 'tanya', 'shruti', 'suhani', 'kavitha', 'rupali'].map((s) => ({ model: 'bulbul:v3', speaker: s })),
  ...[
    'roopa_hi_companion',
    'shalini_hi_companion',
    'suman_hi_companion',
    'ishita_enhi_companion',
    'simran_enhi_companion',
    'sanchita_enhi_companion',
    'shalini_enhi_companion',
    'ritu_hi_medical',
    'ritu_hi_customer_warm',
    'priya_hi_recovery',
    'sanchita_hi_assistant',
    'kavya_hi_conversational',
  ].map((s) => ({ model: 'bulbul:v4-flash', speaker: s })),
]
const CURRENT = 'kavya'

async function make(voice, lang) {
  const [code, text] = LINES[lang]
  const params = { text, language_code: code, model: voice.model, speaker: voice.speaker, output_audio_codec: 'mp3', ...(voice.model === 'bulbul:v3' ? { pace: 0.9 } : {}) }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await client.textToSpeech.convert(params, { timeoutInSeconds: 20, maxRetries: 0 })
      const file = `${voice.speaker}-${lang}.mp3`
      writeFileSync(new URL(file, OUT), Buffer.from(r.audios[0], 'base64'))
      return { file }
    } catch (e) {
      if (attempt === 1 || (e.statusCode && e.statusCode < 500)) return { error: e.statusCode === 400 ? 'not available in this language' : `failed (${e.statusCode ?? e.message})` }
    }
  }
}

const jobs = VOICES.flatMap((v) => Object.keys(LINES).map((lang) => ({ v, lang })))
const results = new Map()
let next = 0
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < jobs.length) {
      const { v, lang } = jobs[next++]
      results.set(`${v.speaker}/${lang}`, await make(v, lang))
      process.stdout.write('.')
    }
  }),
)

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const card = (v) => {
  const [name, ...rest] = v.speaker.split('_')
  const style = rest.length ? rest.slice(1).join(' ') : 'all languages'
  const cells = Object.keys(LINES)
    .map((lang) => {
      const r = results.get(`${v.speaker}/${lang}`)
      return `<div class="cell"><span class="lang">${{ hi: 'हिन्दी', ta: 'தமிழ்', en: 'English' }[lang]}</span>${r.file ? `<audio controls preload="none" src="${r.file}"></audio>` : `<span class="err">${esc(r.error)}</span>`}</div>`
    })
    .join('')
  return `<article class="${v.speaker === CURRENT ? 'current' : ''}"><h3>${esc(name[0].toUpperCase() + name.slice(1))} <small>${esc(style)}</small>${v.speaker === CURRENT ? '<b>current</b>' : ''}</h3><code>${v.model} · ${v.speaker}</code>${cells}</article>`
}
const section = (title, note, model) => `<h2>${title}</h2><p class="note">${note}</p><div class="grid">${VOICES.filter((v) => v.model === model).map(card).join('')}</div>`

writeFileSync(
  new URL('index.html', OUT),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Aashna voice audition</title>
<style>
body{margin:0;padding:28px;font:16px/1.45 system-ui,'Nirmala UI',sans-serif;background:#fbf6ee;color:#2b211b}
h1{margin:0 0 4px;font-size:26px}h2{margin:30px 0 2px;font-size:20px}.note{margin:0 0 12px;color:#5b4a3f;max-width:820px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
article{background:#fffdf9;border:1.5px solid #f3dfc0;border-radius:16px;padding:14px 16px}
article.current{border-color:#ef9f2e;box-shadow:0 0 0 3px #fdebd0}
h3{margin:0;font-size:18px;display:flex;align-items:center;gap:8px}h3 small{font-weight:500;color:#85725f;font-size:13px}
h3 b{margin-left:auto;font-size:12px;background:#ef9f2e;color:#fff;border-radius:99px;padding:2px 9px}
code{display:block;margin:2px 0 8px;font-size:12px;color:#85725f}
.cell{display:flex;align-items:center;gap:10px;margin-top:6px}.lang{width:58px;font-size:14px;color:#5b4a3f;flex:none}
audio{width:100%;height:34px}.err{font-size:13px;color:#a8650c}
</style>
<h1>Which voice should Aashna have?</h1>
<p class="note">Each voice says the same three lines. Listen with the volume of a phone speaker in mind, and imagine a 70-year-old hearing it. Tell Claude the name you like (and whether it should be slower or faster).</p>
${section('Bulbul v3 — one voice for all three languages', 'The same person speaks Hindi, Tamil and English, so Aashna sounds identical whichever language Amma picks. Speed can be set from 0.5 to 2 (these are at 0.9).', 'bulbul:v3')}
${section('Bulbul v4-flash — newer, more expressive personas', 'More natural and emotional, made for one style ("companion", "medical"…). These are Hindi/English personas (Sarvam has no female Tamil one yet); they can read Tamil, but listen closely to the Tamil column for an accent.', 'bulbul:v4-flash')}
</html>`,
)
const failed = [...results.values()].filter((r) => r.error).length
console.log(`\n${results.size - failed} clips made, ${failed} not available. Open: ${decodeURIComponent(new URL('index.html', OUT).pathname).replace(/^\//, '')}`)
