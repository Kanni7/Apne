import { SarvamAIClient } from 'sarvamai'
import type { Lang, VoiceId } from './contract.js'

const LANG_CODE = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' } as const

/* Hindi and English keep English words (medicine names, "BP") in Latin letters: codemix.
   Tamil writes everything in Tamil script, names included, which reads better for a Tamil speaker. */
const STT_MODE = { en: 'codemix', hi: 'codemix', ta: 'transcribe' } as const

/* One voice per character. Roopa, Ishita and Ritu were chosen from the audition (npm run voices); Shalini and Suman
   were in it too, and give the other two women their own voices. The v4-flash personas are tuned for Hindi and
   English but read Tamil too; Ritu (v3) is the same voice in every language and is read a little slower.
   Shubh and Ratan are the men's voices (Beta's and Karan's), picked from Sarvam's list without an audition:
   Sarvam's one male companion persona, and a calm, warm one. */
const VOICES = {
  roopa: { model: 'bulbul:v4-flash', speaker: 'roopa_hi_companion' },
  ishita: { model: 'bulbul:v4-flash', speaker: 'ishita_enhi_companion' },
  ritu: { model: 'bulbul:v3', speaker: 'ritu', pace: 0.9 },
  shalini: { model: 'bulbul:v4-flash', speaker: 'shalini_enhi_companion' },
  suman: { model: 'bulbul:v4-flash', speaker: 'suman_hi_companion' },
  shubh: { model: 'bulbul:v4-flash', speaker: 'shubh_enhi_companion' },
  ratan: { model: 'bulbul:v4-flash', speaker: 'ratan_hi_latenight_warm' },
} as const satisfies Record<VoiceId, { model: string; speaker: string; pace?: number }>

/* Sarvam is usually quick (about 1 s) but now and then a request stalls for a minute. A stalled call is abandoned
   after a few seconds and tried once more, which nearly always comes back fast. */
async function twoTries<T>(call: (timeoutInSeconds: number) => Promise<T>, timeoutInSeconds: number): Promise<T> {
  try {
    return await call(timeoutInSeconds)
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    if (status !== undefined && status < 500 && status !== 408) throw e
    return call(timeoutInSeconds + 2)
  }
}

let client: SarvamAIClient | null = null
function sarvam(key: string) {
  client ??= new SarvamAIClient({ apiSubscriptionKey: key })
  return client
}

/* Browsers label recordings "audio/webm;codecs=opus"; Sarvam accepts "audio/webm" but not the codec suffix. */
const ACCEPTED = /^(audio\/(mpeg|mp3|wav|x-wav|wave|aac|ogg|opus|flac|mp4|x-m4a|amr|webm)|video\/webm)$/
const EXT: Record<string, string> = { 'audio/webm': 'webm', 'video/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' }

export function cleanAudio(audio: Blob): File {
  const base = audio.type.split(';')[0].trim().toLowerCase()
  const type = ACCEPTED.test(base) ? base : 'audio/webm'
  return new File([audio], `speech.${EXT[type] ?? 'webm'}`, { type })
}

export async function transcribe(key: string, audio: Blob, lang: Lang, keyterms: string[]) {
  const file = cleanAudio(audio)
  const res = await twoTries(
    (timeoutInSeconds) =>
      sarvam(key).speechToText.transcribe(
        {
          file,
          model: 'saaras:v4',
          mode: STT_MODE[lang],
          language_code: LANG_CODE[lang],
          ...(keyterms.length ? { keyterms: keyterms.slice(0, 50).map((k) => k.slice(0, 64)) } : {}),
        },
        { timeoutInSeconds, maxRetries: 0 },
      ),
    8,
  )
  return { text: res.transcript ?? '', language: res.language_code ?? null }
}

export async function speak(key: string, text: string, lang: Lang, voiceId: VoiceId, pace?: number): Promise<Uint8Array<ArrayBuffer>> {
  const voice = VOICES[voiceId] ?? VOICES.roopa
  const speed = pace ?? ('pace' in voice ? voice.pace : undefined)
  const res = await twoTries(
    (timeoutInSeconds) =>
      sarvam(key).textToSpeech.convert(
        {
          text,
          language_code: LANG_CODE[lang],
          model: voice.model,
          speaker: voice.speaker,
          output_audio_codec: 'mp3',
          ...(speed !== undefined ? { pace: speed } : {}),
          ...(voice.model === 'bulbul:v3' ? { enable_preprocessing: true } : {}),
        },
        { timeoutInSeconds, maxRetries: 0 },
      ),
    7,
  )
  const b64 = res.audios?.[0]
  if (!b64) throw new Error('Sarvam returned no audio')
  return new Uint8Array(Buffer.from(b64, 'base64'))
}
