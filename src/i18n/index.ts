import { useCallback } from 'react'
import { AVATAR_NAMES, type AashnaLook, type Lang, type Localized } from '../state/types'
import { manLine, STRINGS, type StringKey } from './strings'

export type Vars = Record<string, string | number>

/** man: the companion is Beta or Karan, so his own lines take a man's words where his language marks it (Hindi verbs). */
export function translate(lang: Lang, key: StringKey, vars?: Vars, man = false, avatar: AashnaLook = 'braid'): string {
  let s = (man ? manLine(lang, key) : undefined) ?? STRINGS[lang][key] ?? STRINGS.en[key]
  s = s.replaceAll('{wakeName}', loc(AVATAR_NAMES[avatar], lang))
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

export type T = (key: StringKey, vars?: Vars) => string

export function useT(lang: Lang, man = false, avatar: AashnaLook = 'braid'): T {
  return useCallback((key, vars) => translate(lang, key, vars, man, avatar), [lang, man, avatar])
}

export function loc(text: Localized | undefined, lang: Lang): string {
  if (!text) return ''
  return text[lang] ?? text.en
}

export { LANG_NAMES, type StringKey } from './strings'
