/* Every language's words: one file each in ./lang (what each holds: ./pack.ts), the list of languages in
   api/_lib/languages.ts. */
import { LANGS, LANGUAGES, type Lang } from '../../api/_lib/languages'
import type { AashnaLook, Localized } from '../state/types'
import * as en from './lang/en'
import * as hi from './lang/hi'
import * as bn from './lang/bn'
import * as mr from './lang/mr'
import * as te from './lang/te'
import * as ta from './lang/ta'
import * as kn from './lang/kn'
import * as gu from './lang/gu'
import * as ur from './lang/ur'
import * as or from './lang/or'
import * as ml from './lang/ml'
import * as pa from './lang/pa'
import * as assamese from './lang/as'
import * as mai from './lang/mai'
import * as sat from './lang/sat'
import * as ks from './lang/ks'
import * as ne from './lang/ne'
import * as sd from './lang/sd'
import * as doi from './lang/doi'
import * as kok from './lang/kok'
import * as mni from './lang/mni'
import * as brx from './lang/brx'
import * as sa from './lang/sa'
import type { Pack, SampleWord, SpokenEnglish, StringKey } from './pack'

export type { StringKey }

/** A language in the list without its file here stops the build. */
const PACKS: Record<Lang, Pack> = {
  en,
  hi,
  bn,
  mr,
  te,
  ta,
  kn,
  gu,
  ur,
  or,
  ml,
  pa,
  as: assamese,
  mai,
  sat,
  ks,
  ne,
  sd,
  doi,
  kok,
  mni,
  brx,
  sa,
}

export const STRINGS = Object.fromEntries(LANGS.map((l) => [l, PACKS[l].strings])) as Record<Lang, Record<StringKey, string>>

export function manLine(lang: Lang, key: StringKey): string | undefined {
  return PACKS[lang].man?.[key]
}

export const LANG_NAMES = Object.fromEntries(
  LANGS.map((l) => [l, { native: LANGUAGES[l].native, english: LANGUAGES[l].english, hello: LANGUAGES[l].hello }]),
) as Record<Lang, { native: string; english: string; hello: string }>

/** One word, in every language that has it. */
function localized(pick: (p: Pack) => string | undefined): Localized {
  const out: Localized = { en: pick(PACKS.en) ?? '' }
  for (const l of LANGS) {
    const v = pick(PACKS[l])
    if (v) out[l] = v
  }
  return out
}

/** Each character's name in every language, as shown and said. */
export const AVATAR_NAMES = Object.fromEntries(
  (Object.keys(en.names) as AashnaLook[]).map((look) => [look, localized((p) => p.names[look][0])]),
) as Record<AashnaLook, Localized>

/** Every way a character's name may be written, in every script, for "Hi Aashna". */
export function namesHeard(look: AashnaLook): string[] {
  return LANGS.flatMap((l) => PACKS[l].names[look])
}

/** "Hi" and "Hello" in every script. */
export const GREETINGS: readonly string[] = LANGS.flatMap((l) => PACKS[l].greetings)

/** A word of the sample family in every language. */
export function sampleWord(key: SampleWord): Localized {
  return localized((p) => p.sample[key])
}

/** English number words and medicine words in a language's own letters, for the free plan's phone voice. */
export function spokenEnglish(lang: Lang): SpokenEnglish | undefined {
  return PACKS[lang].spokenEnglish
}
