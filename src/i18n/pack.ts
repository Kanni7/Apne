/* What each language's file in ./lang holds. English (lang/en.ts) is the model: every other language has the same
   keys, and TypeScript and the tests refuse one with anything missing. */
import type { AashnaLook } from '../state/types'
import type { SampleWord, StringKey } from './lang/en'

export type { SampleWord, StringKey }

/** English as an Indian says it, written in a language's own letters, for the free plan's phone voice: a Hindi voice
    garbles "Shelcal 500" in Latin letters but says "शेलकैल फ़ाइव हंड्रेड" right. */
export interface SpokenEnglish {
  /** English number words: 0–19, then twenty…ninety (the first two empty), hundred, thousand, point. */
  numbers: { ones: string[]; tens: string[]; hundred: string; thousand: string; point: string }
  /** Common English words of medicine (lower case): the sample medicines, mg, tablet, BP… */
  words: Record<string, string>
}

export interface Pack {
  /** Every word on the screen, and the companion's fixed spoken lines. */
  strings: Record<StringKey, string>
  /** Where the companion's own words change when he is a man (Beta or Karan): Hindi verbs, say. */
  man?: Partial<Record<StringKey, string>>
  /** Each character's name in this script: first as it is shown and said, then other ways speech-to-text writes it
      (so "Hi Aashna" is heard in every language). */
  names: Record<AashnaLook, readonly string[]>
  /** "Hi" and "Hello" as speech-to-text writes them in this script. */
  greetings: readonly string[]
  /** The sample family's words (the demo's medicines, contacts and last visit). */
  sample: Record<SampleWord, string>
  /** Only for a free-plan language with its own script. */
  spokenEnglish?: SpokenEnglish
}
