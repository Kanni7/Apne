import { LANGUAGES } from '../../api/_lib/languages'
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

/** A clock time the way people say it: "1:30 PM", "दोपहर 1:30 बजे", "மதியம் 1:30 மணிக்கு". */
export function sayTime(hhmm: string, lang: Lang): string {
  const mins = toMinutes(hhmm)
  const h24 = Math.floor(mins / 60)
  const m = mins % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const clock = `${h12}:${pad(m)}`
  const words = LANGUAGES[lang].clock
  if (!words) return `${clock} ${h24 < 12 ? 'AM' : 'PM'}`
  return words.say.replace('{part}', words[dayPart(hhmm)]).replace('{time}', clock)
}

/** Short clock label without the trailing "baje/manikku" (only the part of the day and the time), for lists. */
export function clockLabel(hhmm: string, lang: Lang): string {
  const mins = toMinutes(hhmm)
  const h24 = Math.floor(mins / 60)
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const clock = `${h12}:${pad(mins % 60)}`
  const words = LANGUAGES[lang].clock
  if (!words) return `${clock} ${h24 < 12 ? 'AM' : 'PM'}`
  return `${words[dayPart(hhmm)]} ${clock}`
}

/** A date in the language's own words (api/_lib/languages.ts); English with the browser's own. */
function dateIn(d: Date, lang: Lang, form: 'long' | 'short'): string {
  const cal = LANGUAGES[lang].calendar
  if (!cal) return new Intl.DateTimeFormat('en-IN', form === 'long' ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' }).format(d)
  return cal[form].replace('{weekday}', cal.days[d.getDay()]).replace('{day}', String(d.getDate())).replace('{month}', cal.months[d.getMonth()])
}

export function longDate(d: Date, lang: Lang): string {
  return dateIn(d, lang, 'long')
}

export function shortDate(ts: number, lang: Lang = 'en'): string {
  return dateIn(new Date(ts), lang, 'short')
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
