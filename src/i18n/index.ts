import { useCallback } from 'react'
import type { Lang, Localized } from '../state/types'
import { HINDI_MAN, STRINGS, type StringKey } from './strings'

export type Vars = Record<string, string | number>

/** man: the companion is Beta or Karan, so his own Hindi lines take the masculine verbs. */
export function translate(lang: Lang, key: StringKey, vars?: Vars, man = false): string {
  let s = (man && lang === 'hi' ? HINDI_MAN[key] : undefined) ?? STRINGS[lang][key] ?? STRINGS.en[key]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export type T = (key: StringKey, vars?: Vars) => string

export function useT(lang: Lang, man = false): T {
  return useCallback((key, vars) => translate(lang, key, vars, man), [lang, man])
}

export function loc(text: Localized | undefined, lang: Lang): string {
  if (!text) return ''
  return text[lang] ?? text.en
}

export { LANG_NAMES, type StringKey } from './strings'
