import { describe, expect, it } from 'vitest'
import { englishNumber, spellEnglish } from './sayEnglish'

const none = () => undefined

describe('medicine names for the phone voice', () => {
  it('says a medicine and its strength in English, in Hindi letters, and leaves times in Hindi', () => {
    expect(spellEnglish('अगली दवा Shelcal 500 दोपहर 2 बजे है।', 'hi', none)).toEqual({ text: 'अगली दवा शेलकैल फ़ाइव हंड्रेड दोपहर 2 बजे है।', unknown: [] })
    expect(spellEnglish('Telma 40 और Metformin 500 ले ली?', 'hi', none).text).toBe('टेल्मा फ़ोर्टी और मेटफ़ॉर्मिन फ़ाइव हंड्रेड ले ली?')
  })

  it('does the same in Tamil, with units', () => {
    expect(spellEnglish('Amlodipine 5 mg சாப்பிடுங்கள்', 'ta', none).text).toBe('அம்லோடிபின் ஃபைவ் மில்லிகிராம் சாப்பிடுங்கள்')
    expect(spellEnglish('SHELCAL 500mg', 'ta', none).text).toBe('ஷெல்கால் ஃபைவ் ஹண்ட்ரட் மில்லிகிராம்')
  })

  it('reports words it cannot spell, keeps them as they are, and uses learned spellings', () => {
    expect(spellEnglish('Dolo 650 लीजिए', 'hi', none)).toEqual({ text: 'Dolo सिक्स फ़िफ़्टी लीजिए', unknown: ['dolo'] })
    expect(spellEnglish('Dolo 650 लीजिए', 'hi', (w) => (w === 'dolo' ? 'डोलो' : undefined)).text).toBe('डोलो सिक्स फ़िफ़्टी लीजिए')
  })

  it('leaves text with no English alone', () => {
    expect(spellEnglish('दवा दोपहर 2 बजे है।', 'hi', none)).toEqual({ text: 'दवा दोपहर 2 बजे है।', unknown: [] })
  })

  it('says strengths the way people do', () => {
    const en = (n: string) => englishNumber(n, 'hi')
    expect(en('10')).toBe('टेन')
    expect(en('40')).toBe('फ़ोर्टी')
    expect(en('25')).toBe('ट्वेंटी फ़ाइव')
    expect(en('500')).toBe('फ़ाइव हंड्रेड')
    expect(en('650')).toBe('सिक्स फ़िफ़्टी')
    expect(en('105')).toBe('वन हंड्रेड फ़ाइव')
    expect(en('1000')).toBe('वन थाउज़ंड')
    expect(en('1500')).toBe('फ़िफ़्टीन हंड्रेड')
    expect(en('2.5')).toBe('टू पॉइंट फ़ाइव')
  })
})
