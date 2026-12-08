/* Button presses from the APNE clip. The help countdown and Aashna's talk button live inside the parent app's
   screen (ElderApp), so presses are passed there through this small listener list instead of the shared store. */
import type { ClipButton } from './types'

const listeners = new Set<(b: ClipButton) => void>()

export function onClipPress(listener: (b: ClipButton) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function emitClipPress(button: ClipButton) {
  for (const l of listeners) l(button)
}
