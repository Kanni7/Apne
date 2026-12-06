import { useCallback } from 'react'
import type { Lang, Localized } from '../state/types'
import { STRINGS, type StringKey } from './strings'

export type Vars = Record<string, string | number>

export function translate(lang: Lang, key: StringKey, vars?: Vars): string {
  let s = STRINGS[lang][key] ?? STRINGS.en[key]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export type T = (key: StringKey, vars?: Vars) => string

export function useT(lang: Lang): T {
  return useCallback((key, vars) => translate(lang, key, vars), [lang])
}

export function loc(text: Localized | undefined, lang: Lang): string {
  if (!text) return ''
  return text[lang] ?? text.en
}

export { LANG_NAMES, type StringKey } from './strings'
