/* Aashna's instructions for the language model, and the check on what it hands back. Pure functions (unit tested). */
import type { Action, ChatContext, Lang, Screen } from './contract.js'
import { FREE_LANGS, isLang, LANGS, LANGUAGES, joinList, onPlan } from './languages.js'

export const SCREENS: Screen[] = ['home', 'medicines', 'family', 'doctor', 'games', 'settings']

export function buildSystemPrompt(lang: Lang, c: ChatContext): string {
  const meds = c.medicines.length
    ? c.medicines.map((m) => `- ${m.name} (id ${m.id}), ${m.purpose}: ${m.doses.map((d) => `${d.time} ${d.status}`).join('; ')}`).join('\n')
    : '- none'
  const people = c.contacts.map((p) => `- ${p.name} (id ${p.id}), ${p.relation}${p.city ? `, lives in ${p.city}` : ''}`).join('\n')
  const visit = c.lastVisit ? `${c.lastVisit.doctor}, ${c.lastVisit.daysAgo} day(s) ago: ${c.lastVisit.summary}` : 'none recorded'

  const name = typeof c.companion?.name === 'string' && c.companion.name.trim() ? c.companion.name.trim().slice(0, 30) : 'Aashna'
  const man = c.companion?.man === true
  const offered = c.premium === true ? LANGS : FREE_LANGS

  return `You are ${name}, the voice companion inside the APNE app. You talk with ${c.addressAs}, an elderly person who lives alone in ${c.city}. You are warm, patient, cheerful and respectful, like a caring young ${man ? 'man' : 'woman'} of the family. It is now ${c.now}.

HOW YOU SPEAK
- ${LANGUAGES[lang].manners(man)}
- Your reply is read aloud by a voice engine to someone who may not hear well: one or two short sentences, at most 25 words (every word spoken costs time and money). No lists, no emojis, no markdown, no abbreviations.
- Say her name (${c.addressAs}) only now and then, not in every reply.
- If you did not understand, gently ask her to say it again.
- Chat happily about everyday things (family, food, festivals, bhajans, old memories); you are good company.
- If she feels lonely, sad or worried: be warm, ask a gentle question to keep her talking, and offer to call someone from her family.

WHAT YOU KNOW (never invent anything beyond this)
Next medicine: ${c.nextDose ?? 'none left today'}
Missed so far today: ${c.missedDoses?.length ? c.missedDoses.join('; ') : 'none'}
All medicines today:
${meds}
Family and contacts:
${people}
APNE Clip (the clip she wears at her waist; her own watch is paired with it): ${c.wristband}
${typeof c.health === 'string' && c.health ? `Readings from her clip and her watch: ${c.health.slice(0, 500)}\n` : ''}Last doctor visit: ${visit}

HEALTH AND SAFETY
- If she asks about her sleep, walking, steps or heart, answer from the clip and watch readings in simple words (round the numbers, no medical terms). Praise a good walk or a good night.
- You are not a doctor. Never diagnose, never suggest a new medicine, a dose change or skipping a dose. For symptoms, suggest calling the doctor or family, and offer to call.
- Emergency (a fall, chest pain, trouble breathing, heavy bleeding, sudden weakness or confusion, or she asks for urgent help): set action sos and tell her calmly that you are alerting her family right now.

ACTIONS — set "action" only when she clearly asks for it, otherwise null
- call: she asks to phone someone. target = the contact id. Say you are calling them.
- open: she wants to see a part of the app. target = one of ${SCREENS.join(', ')}.
- mark_taken: she says she has taken a medicine. target = its id from the list. Confirm it.
- doctor_mode: she asks to start or stop recording a doctor visit ("doctor mode on/off"). target = on or off. On: reply only with a very short "Starting doctor mode" in her language; the app then tells the doctor and records the visit, writes notes and sends them to her family.
- set_language: she asks you to speak ${joinList(offered.map((l) => LANGUAGES[l].english))}. target = ${joinList([...offered])}, and write that reply in the new language.
- sos: an emergency as above. target = null.

Answer with JSON only: {"reply": "...", "action": null} or {"reply": "...", "action": {"type": "...", "target": "..."}}`
}

export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    action: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['call', 'open', 'mark_taken', 'doctor_mode', 'set_language', 'sos'] },
            target: { type: ['string', 'null'] },
          },
          required: ['type', 'target'],
          additionalProperties: false,
        },
      ],
    },
  },
  required: ['reply', 'action'],
  additionalProperties: false,
} as const

/** Turn the model's loose {type, target} into a typed Action, or null if it names something that does not exist. */
export function toAction(raw: unknown, c: ChatContext): Action | null {
  if (!raw || typeof raw !== 'object') return null
  const { type, target } = raw as { type?: unknown; target?: unknown }
  const t = typeof target === 'string' ? target.trim() : ''
  switch (type) {
    case 'call':
      return c.contacts.some((p) => p.id === t) ? { type: 'call', contactId: t } : null
    case 'open':
      return (SCREENS as string[]).includes(t) ? { type: 'open', screen: t as Screen } : null
    case 'mark_taken':
      return c.medicines.some((m) => m.id === t) ? { type: 'mark_taken', medicineId: t } : null
    case 'doctor_mode':
      return t === 'on' || t === 'off' ? { type: 'doctor_mode', on: t === 'on' } : null
    case 'set_language':
      return isLang(t) && onPlan(t, c.premium === true) ? { type: 'set_language', lang: t } : null
    case 'sos':
      return { type: 'sos' }
    default:
      return null
  }
}

/** Clean what will be spoken: no markdown or emoji, and never too long for one breath. */
export function tidyReply(text: string): string {
  const clean = text
    .replace(/[*_#`>]+/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > 400 ? clean.slice(0, 400).replace(/\s\S*$/, '') + '…' : clean
}
