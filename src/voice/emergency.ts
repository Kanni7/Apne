/* Phrases that mean danger in any of her languages (each language's list is in api/_lib/languages.ts). When one is
   heard, the Help countdown starts at once, before (and regardless of) the language model, so it still works if the AI is slow or down. Only unambiguous
   phrases live here; softer ones ("help", "मदद") are left to the model, which can tell "help me find the remote"
   from a real emergency. The 5-second cancel still protects against a mistake. */
import { LANGS, LANGUAGES, spellings, type Lang } from '../../api/_lib/languages'

/** The languages whose phrases are listened for: hers, and English and Hindi, which so many mix in. Only those, so a
    phrase of one language cannot set off an alarm in another written in the same letters. Without hers: all. */
export function heardIn(lang?: Lang): Lang[] {
  return lang ? [...new Set<Lang>([lang, 'en', 'hi'])] : LANGS
}

export function soundsLikeEmergency(text: string, lang?: Lang): boolean {
  const heard = spellings(text)
  return heardIn(lang).some((l) => LANGUAGES[l].emergency.some((re) => heard.some((h) => re.test(h))))
}
