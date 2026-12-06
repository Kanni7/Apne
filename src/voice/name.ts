/* Whether a transcript contains Aashna's name, however the speech service spelled it: Aashna, Ashna, Asna,
   "Hi Ashna", आशना, आश्ना, ஆஷ்னா … After "Hi Aashna" wakes her on the phone, this confirms that it really was her
   name, so a TV or another voice that happened to sound like it makes her go quiet instead of answering. */

export function callsAashna(text: string): boolean {
  const t = text.normalize('NFC').toLowerCase()
  if (/a+s+h*a?n+a/.test(t.replace(/[^a-z]/g, ''))) return true
  if (/[आअ]\s*[शसष]\s*्?\s*[नण]/.test(t)) return true
  return /[ஆஅ]\s*[ஷஸசஶ]\s*்?\s*[னநண]/.test(t)
}
