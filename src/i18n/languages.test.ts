/* Every language is complete: its entry in api/_lib/languages.ts and its file in src/i18n/lang. */
import { describe, expect, it } from 'vitest'
import { FREE_LANGS, forPlan, hasScript, LANGS, language, onPlan, sarvamCode, scriptOf, spellings } from '../../api/_lib/languages'
import { upgrade } from '../state/store'
import { createSampleState } from '../state/sample'
import { clockLabel, longDate, sayTime, shortDate } from '../state/time'
import { AASHNA_LOOKS } from '../state/types'
import { callsCompanion } from '../voice/name'
import { soundsLikeEmergency } from '../voice/emergency'
import { saysDoctorModeOff, scriptLang, spokenLanguages } from '../doctor/text'
import { AVATAR_NAMES, GREETINGS, namesHeard, sampleWord, spokenEnglish, STRINGS, type StringKey } from './strings'
import { translate } from '.'

const own = (lang: (typeof LANGS)[number]) => (hasScript(lang) ? new RegExp(`[${scriptOf(lang).range}]`, 'u') : /[A-Za-z]/)
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
const KEYS = Object.keys(STRINGS.en) as StringKey[]

describe('the language list', () => {
  it('has all 22 languages of the Eighth Schedule and English', () => {
    expect(LANGS).toHaveLength(23)
    expect(FREE_LANGS).toEqual(['en', 'hi', 'bn', 'mr', 'te', 'ta', 'kn'])
  })

  it.each(LANGS)('%s: entry complete, hints and clock words in its own script', (lang) => {
    const l = language(lang)
    expect(l.locale).toMatch(/^[a-z]{2,3}-IN$/)
    expect(sarvamCode(lang)).toMatch(/^[a-z]{2,3}-IN$/)
    expect(l.emergency.length).toBeGreaterThanOrEqual(3)
    expect(l.doctorOff.length).toBeGreaterThanOrEqual(1)
    // A /g pattern remembers where it stopped and would miss the next sentence.
    for (const re of [...l.emergency, ...l.doctorOff]) expect(re.flags, String(re)).not.toMatch(/[gy]/)
    for (const man of [false, true]) expect(l.manners(man).length).toBeGreaterThan(60)
    for (const text of [l.native, l.hello, l.whisperHint, l.visitHint]) expect(text).toMatch(own(lang))
    if (lang !== 'en') {
      expect(l.clock).not.toBeNull()
      expect(sayTime('14:30', lang)).toContain('2:30')
      expect(sayTime('14:30', lang)).not.toMatch(/\{|\}/)
      expect(clockLabel('08:00', lang)).toContain(l.clock!.morning)
      // Dates in its own words, the same in every browser, with digits 0–9 as in doses and times.
      const cal = l.calendar!
      expect(cal.days).toHaveLength(7)
      expect(cal.months).toHaveLength(12)
      for (const w of [...cal.days, ...cal.months]) expect(w).toMatch(own(lang))
      expect(longDate(new Date(2026, 11, 8), lang)).toContain(cal.days[2])
      expect(longDate(new Date(2026, 11, 8), lang)).toMatch(/(^|\D)8(\D|$)/)
      expect(shortDate(new Date(2026, 0, 31).getTime(), lang)).toBe(cal.short.replace('{day}', '31').replace('{month}', cal.months[0]))
    }
    // Nothing ordinary sounds like an emergency or like "doctor mode off".
    for (const calm of [l.whisperHint, l.visitHint, l.hello]) {
      expect(soundsLikeEmergency(calm, lang), calm).toBe(false)
      expect(saysDoctorModeOff(calm, lang), calm).toBe(false)
    }
  })

  it.each(LANGS.filter((l) => language(l).premiumOnly))('%s (Premium only) falls back to a free language', (lang) => {
    expect(FREE_LANGS).toContain(language(lang).fallback)
    expect(forPlan(lang, false)).toBe(language(lang).fallback)
    expect(forPlan(lang, true)).toBe(lang)
    expect(onPlan(lang, false)).toBe(false)
  })
})

describe('every language file', () => {
  it.each(LANGS.filter((l) => l !== 'en'))('%s has every line, in its script, with the same {placeholders}', (lang) => {
    const untranslated: string[] = []
    for (const k of KEYS) {
      const v = STRINGS[lang][k]
      expect(v, k).toBeTruthy()
      expect(holes(v), k).toEqual(holes(STRINGS.en[k]))
      if (!own(lang).test(v)) untranslated.push(k)
    }
    expect(untranslated.length, untranslated.join(', ')).toBeLessThanOrEqual(4)
  })

  it.each(LANGS)('%s names every character and has the sample family', (lang) => {
    for (const look of AASHNA_LOOKS) expect(AVATAR_NAMES[look][lang], look).toMatch(own(lang))
    expect(translate(lang, 'aashna')).toBe(AVATAR_NAMES.braid[lang])
    for (const k of ['oneTablet', 'forBp', 'priya', 'kamalaJi', 'visitForHer'] as const) expect(sampleWord(k)[lang], k).toBeTruthy()
  })

  it.each(FREE_LANGS.filter(hasScript))('%s (free) can say English medicine names in its own letters', (lang) => {
    const s = spokenEnglish(lang)!
    expect(s.numbers.ones).toHaveLength(20)
    expect(s.words.telma).toMatch(own(lang))
    expect(language(lang).spellExamples).toMatch(own(lang))
  })

  it('Hindi never uses the informal tu/tum', () => {
    for (const v of Object.values(STRINGS.hi)) expect(v).not.toMatch(/(^|\s)(तू|तुम|तुम्हारा|तुम्हें)(\s|$)/)
  })

  it('hears "Hi Aashna" in every script', () => {
    for (const lang of LANGS) {
      const hi = (GREETINGS.find((g) => own(lang).test(g)) ?? 'hi') + ' '
      expect(callsCompanion(hi + AVATAR_NAMES.braid[lang], 'braid'), lang).toBe(true)
    }
    expect(namesHeard('karan').length).toBeGreaterThan(LANGS.length - 1)
  })
})

describe('plans', () => {
  it('a phone saved on Premium in Gujarati opens on Free in Hindi', () => {
    const s = createSampleState(new Date())
    const saved = { ...s, settings: { ...s.settings, premium: false, elderLang: 'gu' as const } }
    expect(upgrade(saved).settings.elderLang).toBe('hi')
    expect(upgrade({ ...saved, settings: { ...saved.settings, premium: true } }).settings.elderLang).toBe('gu')
  })

  it('a language this version does not know becomes Hindi', () => {
    const s = createSampleState(new Date())
    expect(upgrade({ ...s, settings: { ...s.settings, elderLang: 'xx' as never } }).settings.elderLang).toBe('hi')
  })
})

describe('letters stored two ways', () => {
  it('finds a Help phrase whether speech-to-text joins the dot to the letter or not', () => {
    const joined = 'बचाओ, मैं गिर प\u095Cी' // ड़ as one character (U+095C)
    const split = joined.normalize('NFD') // ड + nukta
    expect(joined).not.toBe(split)
    expect(spellings(split)).toContain(joined)
    expect(spellings(joined)).toContain(split)
    expect(soundsLikeEmergency(split, 'hi') && soundsLikeEmergency(joined, 'hi')).toBe(true)
  })
})

describe('scripts shared by languages', () => {
  it('names her language for a Devanagari transcript when she speaks Marathi', () => {
    expect(spokenLanguages(['डॉक्टर म्हणाले sugar थोडी जास्त आहे'], 'mr')).toEqual(['Marathi', 'English'])
    expect(spokenLanguages(['BP थोड़ा high है'])).toEqual(['Hindi', 'English'])
    expect(scriptLang(['ডাক্তার'], 'as')).toBe('as')
    expect(scriptLang(['ডাক্তার'])).toBe('bn')
  })
})
