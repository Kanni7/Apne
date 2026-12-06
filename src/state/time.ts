import type { Lang } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "HH:MM" → minutes since midnight. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function minutesOf(d: Date): number {
  return d.getHours() * 60 + d.getMinutes()
}

export function hhmmOf(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night'

export function dayPart(hhmm: string): DayPart {
  const h = Math.floor(toMinutes(hhmm) / 60)
  if (h >= 4 && h < 12) return 'morning'
  if (h >= 12 && h < 16) return 'afternoon'
  if (h >= 16 && h < 19) return 'evening'
  return 'night'
}

const PART_WORD: Record<'hi' | 'ta', Record<DayPart, string>> = {
  hi: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', night: 'रात' },
  ta: { morning: 'காலை', afternoon: 'மதியம்', evening: 'மாலை', night: 'இரவு' },
}

/** A clock time the way people say it: "1:30 PM", "दोपहर 1:30 बजे", "மதியம் 1:30 மணிக்கு". */
export function sayTime(hhmm: string, lang: Lang): string {
  const mins = toMinutes(hhmm)
  const h24 = Math.floor(mins / 60)
  const m = mins % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const clock = `${h12}:${pad(m)}`
  if (lang === 'en') return `${clock} ${h24 < 12 ? 'AM' : 'PM'}`
  const part = PART_WORD[lang][dayPart(hhmm)]
  return lang === 'hi' ? `${part} ${clock} बजे` : `${part} ${clock} மணிக்கு`
}

/** Short clock label without the trailing "baje/manikku", for lists. */
export function clockLabel(hhmm: string, lang: Lang): string {
  const mins = toMinutes(hhmm)
  const h24 = Math.floor(mins / 60)
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const clock = `${h12}:${pad(mins % 60)}`
  if (lang === 'en') return `${clock} ${h24 < 12 ? 'AM' : 'PM'}`
  return `${PART_WORD[lang][dayPart(hhmm)]} ${clock}`
}

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' }

export function longDate(d: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
}

export function shortDate(ts: number, lang: Lang = 'en'): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short' }).format(new Date(ts))
}

/** "just now", "5 min ago", "3 h ago", "2 days ago" (family app, English). */
export function ago(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export function timeOfTs(ts: number): string {
  return hhmmOf(new Date(ts))
}
