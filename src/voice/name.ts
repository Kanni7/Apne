import { GREETINGS, namesHeard } from '../i18n/strings'
import type { AashnaLook } from '../state/types'

// Each character's name in every script, with the ways speech-to-text may write it, is in each language's file
// (src/i18n/lang), as are "hi" and "hello".
const greetings = GREETINGS.map((g) => g.normalize('NFC').toLowerCase())

/** Confirm the addressed name at the start of the turn, before any names in the request itself. */
export function callsCompanion(text: string, look: AashnaLook): boolean {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []
  const first = words[0]
  if (!first) return false
  const names = namesHeard(look).map(name => name.normalize('NFC').toLowerCase())
  if (greetings.includes(first)) return names.includes(words[1])
  return names.includes(first) || greetings.some(greeting => first.startsWith(greeting) && names.includes(first.slice(greeting.length)))
}
