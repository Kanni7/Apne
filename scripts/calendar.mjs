// Writes each language's weekday and month names (Unicode CLDR, from Node's full ICU) into its entry in
// api/_lib/languages/<code>.ts, so dates read the same on every phone whatever its browser knows (Chrome on Android
// has no dates for Odia, Santali, Bodo and others). Run it once for a new language, after adding it to LOCALE below:
//   node scripts/calendar.mjs <code> [<code>...]      (no codes: every language)
import { readFileSync, writeFileSync } from 'node:fs'

const root = '.'
const only = process.argv.slice(2)
const LOCALE = {
  hi: 'hi-IN', bn: 'bn-IN', mr: 'mr-IN', te: 'te-IN', ta: 'ta-IN', kn: 'kn-IN', gu: 'gu-IN', ur: 'ur-IN', or: 'or-IN',
  ml: 'ml-IN', pa: 'pa-Guru-IN', as: 'as-IN', mai: 'mai-IN', sat: 'sat-Olck-IN', ks: 'ks-Arab-IN', ne: 'ne-IN',
  sd: 'sd-Arab-IN', doi: 'doi-IN', kok: 'kok-IN', mni: 'mni-Beng-IN', brx: 'brx-IN', sa: 'sa-IN',
}
// Slips in CLDR's data: a vowel sign typed twice (Bodo's Friday), an ASCII colon for the visarga (Sanskrit's Thursday).
const tidy = (s) => s.replace(/([ऀ-෿])\1+/gu, (m, c) => (/\p{M}/u.test(c) ? c : m)).replace(/([ऀ-ॿ]):/gu, '$1ः')

function pattern(locale, opts) {
  const parts = new Intl.DateTimeFormat(locale, { ...opts, numberingSystem: 'latn' }).formatToParts(new Date(2026, 11, 8))
  return parts.map((p) => (p.type === 'weekday' ? '{weekday}' : p.type === 'day' ? '{day}' : p.type === 'month' ? '{month}' : p.value)).join('')
}

const q = (s) => `'${s.replaceAll("'", "\\'")}'`
for (const [code, locale] of Object.entries(LOCALE)) {
  if (only.length && !only.includes(code)) continue
  if (!Intl.DateTimeFormat.supportedLocalesOf(locale).length) throw new Error(`no CLDR data for ${locale}`)
  const days = [...Array(7)].map((_, i) => tidy(new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(2026, 10, 1 + i)))) // 1 Nov 2026: a Sunday
  const months = [...Array(12)].map((_, i) => tidy(new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(2026, i, 15))))
  const long = pattern(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const short = pattern(locale, { day: 'numeric', month: 'long' })
  const path = `${root}/api/_lib/languages/${code}.ts`
  let src
  try { src = readFileSync(path, 'utf8') } catch { console.log(code, 'no entry yet'); continue }
  const nl = src.includes('\r\n') ? '\r\n' : '\n'
  src = src.replace(/\r\n/g, '\n').replace(/\n  calendar: \{\n[\s\S]*?\n  \},\n/, '\n')
  const block = [
    '  calendar: {',
    `    days: [${days.map(q).join(', ')}],`,
    `    months: [${months.map(q).join(', ')}],`,
    `    long: ${q(long)},`,
    `    short: ${q(short)},`,
    '  },',
  ].join('\n')
  // after the clock: a one-line `clock: {...},` or a block ending in `  },`
  const m = src.match(/\n  clock: \{[^\n]*\},\n/) ?? src.match(/\n  clock: \{\n[\s\S]*?\n  \},\n/)
  if (!m) throw new Error(`${code}: no clock`)
  const at = m.index + m[0].length
  src = src.slice(0, at) + block + '\n' + src.slice(at)
  writeFileSync(path, src.replace(/\n/g, nl))
  console.log(code, long, '|', short, '|', days[2], months[11])
}
