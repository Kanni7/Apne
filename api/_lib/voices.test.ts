/* Sarvam can speak every language: in its own voice, or in the voice of a language written in the same letters (after
   a rewrite into Devanagari for the scripts no voice reads). */
import { describe, expect, it } from 'vitest'
import { hasScript, LANGS, language, sarvamCode, scriptOf } from './languages.js'
import { needsRewrite } from './rewrite.js'
import { lettersFor, voiceFor } from './sarvam.js'

describe('voices', () => {
  it.each(LANGS)('%s: Sarvam can speak it, in its own voice or one that reads its letters', (lang) => {
    const v = voiceFor(lang, 'roopa')
    expect(['en-IN', 'hi-IN', 'bn-IN', 'mr-IN', 'te-IN', 'ta-IN', 'kn-IN', 'gu-IN', 'pa-IN', 'ml-IN', 'od-IN']).toContain(v.code)
    if (needsRewrite(lang)) expect(v.code).toBe('hi-IN')
    else if (language(lang).voice?.as) {
      // the borrowed voice's language is written in the same letters
      const voiceLang = LANGS.find((l) => sarvamCode(l) === v.code)!
      expect(hasScript(voiceLang) && hasScript(lang) && scriptOf(voiceLang).range === scriptOf(lang).range).toBe(true)
    }
  })

  it('speaks Malayalam and Odia with the older voices, keeping each character', () => {
    expect(voiceFor('ml', 'roopa')).toMatchObject({ model: 'bulbul:v3', speaker: 'roopa', code: 'ml-IN' })
    expect(voiceFor('or', 'shubh')).toMatchObject({ model: 'bulbul:v3', speaker: 'shubh', code: 'od-IN' })
    expect(voiceFor('hi', 'roopa')).toMatchObject({ model: 'bulbul:v4-flash', code: 'hi-IN' })
    expect(voiceFor('ne', 'ishita')).toMatchObject({ model: 'bulbul:v4-flash', code: 'hi-IN' })
  })

  it('swaps Assamese-only letters for the Bengali voice, and rewrites Urdu for the Hindi one', () => {
    expect(lettersFor('ৰাতি ৱাহিদ', 'as')).toBe('রাতি ওাহিদ')
    expect(lettersFor('রাত', 'bn')).toBe('রাত')
    expect(needsRewrite('ur') && needsRewrite('ks') && needsRewrite('sd') && needsRewrite('sat')).toBe(true)
    expect(needsRewrite('hi') || needsRewrite('as') || needsRewrite('ne')).toBe(false)
  })
})
