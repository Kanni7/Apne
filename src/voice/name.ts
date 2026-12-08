import { AVATAR_NAMES, type AashnaLook } from '../state/types'

// Common transcription variants in addition to each avatar's three displayed names.
const variants: Record<AashnaLook, string[]> = {
  braid: ['ashna', 'asna', 'आश्ना', 'अशना', 'आसना', 'ஆஷ்னா', 'அஷ்னா', 'ஆசனா', 'ஆஷனா', 'ஆஸ்னா'],
  curls: ['sruti', 'shruthi', 'sruthi', 'शृति', 'श्रुती', 'ஸ்ருதி', 'சுருதி'],
  bob: ['hermena', 'hermeena', 'हर्मिना', 'हर्मीना'],
  bun: ['anna', 'aana', 'अना', 'ஆனா'],
  ponytail: ['nur', 'नूर', 'நூர்'],
  beta: ['betaa', 'बेटा', 'பேட்டா'],
  karan: ['karan', 'karran', 'करण', 'கரண்'],
}

const greetings = ['hi', 'hey', 'hello', 'हाय', 'हाई', 'हे', 'हेलो', 'हैलो', 'ஹாய்', 'ஹை', 'ஹலோ']

/** Confirm the addressed name at the start of the turn, before any names in the request itself. */
export function callsCompanion(text: string, look: AashnaLook): boolean {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []
  const first = words[0]
  if (!first) return false
  const names = [...Object.values(AVATAR_NAMES[look]), ...variants[look]].map(name => name.toLowerCase())
  if (greetings.includes(first)) return names.includes(words[1])
  return names.includes(first) || greetings.some(greeting => first.startsWith(greeting) && names.includes(first.slice(greeting.length)))
}
