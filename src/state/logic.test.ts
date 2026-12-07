import { describe, expect, it } from 'vitest'
import { STRINGS, type StringKey } from '../i18n/strings'
import { createSampleState } from './sample'
import { doseKey, dosesForDay, headlineDose, wellbeing } from './selectors'
import { dayKey, dayPart, sayTime } from './time'
import { LANGS, type AppState } from './types'

const at = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(2026, 11, 5, h, m)
  return d
}

function stateAt(hhmm: string): AppState {
  return createSampleState(at(hhmm))
}

describe('doses', () => {
  it('marks a dose due within the hour after its time, then missed', () => {
    const s = { ...stateAt('06:00'), doseLogs: {} }
    const status = (time: string) => dosesForDay(s, at(time)).find((d) => d.med.id === 'telma')!.status
    expect(status('07:59')).toBe('upcoming')
    expect(status('08:00')).toBe('due')
    expect(status('09:00')).toBe('due')
    expect(status('09:01')).toBe('missed')
  })

  it('treats a logged dose as taken', () => {
    const s = { ...stateAt('06:00'), doseLogs: { [doseKey(dayKey(at('09:00')), 'telma', '08:00')]: { status: 'taken' as const, at: 0, by: 'elder' as const } } }
    expect(dosesForDay(s, at('11:00')).find((d) => d.med.id === 'telma')!.status).toBe('taken')
  })

  it('sorts doses by time', () => {
    const times = dosesForDay(stateAt('06:00'), at('06:00')).map((d) => d.slot.time)
    expect(times).toEqual([...times].sort())
  })

  it('headline prefers due, then missed, then next', () => {
    const s = { ...stateAt('06:00'), doseLogs: {} }
    expect(headlineDose(dosesForDay(s, at('07:00')))).toMatchObject({ kind: 'next' })
    expect(headlineDose(dosesForDay(s, at('08:10')))).toMatchObject({ kind: 'due' })
    expect(headlineDose(dosesForDay(s, at('12:00')))).toMatchObject({ kind: 'missed' })
  })

  it('reports all done when every dose is taken', () => {
    const s = stateAt('06:00')
    const logs: AppState['doseLogs'] = {}
    for (const d of dosesForDay(s, at('23:00'))) logs[d.key] = { status: 'taken', at: 0, by: 'elder' }
    expect(headlineDose(dosesForDay({ ...s, doseLogs: logs }, at('23:00')))).toEqual({ kind: 'all_done' })
  })
})

describe('sample day', () => {
  it('leaves one dose forgotten in the evening so the family view has something to flag', () => {
    const s = stateAt('19:00')
    const missed = dosesForDay(s, at('19:00')).filter((d) => d.status === 'missed')
    expect(missed.map((d) => d.med.id)).toEqual(['shelcal'])
    expect(wellbeing(s, at('19:00')).level).toBe('attention')
  })

  it('is calm in the early morning', () => {
    expect(wellbeing(stateAt('06:30'), at('06:30')).level).toBe('good')
  })

  it('hides missed medicines from the status when she does not share medicines', () => {
    const s = stateAt('19:00')
    expect(wellbeing({ ...s, sharing: { ...s.sharing, medicines: false } }, at('19:00')).level).toBe('good')
  })
})

describe('time words', () => {
  it('says times the way people do', () => {
    expect(sayTime('13:30', 'en')).toBe('1:30 PM')
    expect(sayTime('13:30', 'hi')).toBe('दोपहर 1:30 बजे')
    expect(sayTime('21:00', 'ta')).toBe('இரவு 9:00 மணிக்கு')
    expect(sayTime('00:15', 'en')).toBe('12:15 AM')
  })

  it('splits the day into parts', () => {
    expect(dayPart('08:00')).toBe('morning')
    expect(dayPart('14:00')).toBe('afternoon')
    expect(dayPart('17:30')).toBe('evening')
    expect(dayPart('21:30')).toBe('night')
  })
})

describe('translations', () => {
  const keys = Object.keys(STRINGS.en) as StringKey[]
  const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

  it.each(LANGS.filter((l) => l !== 'en'))('%s has every string, non-empty, with the same {placeholders}', (lang) => {
    for (const k of keys) {
      const v = STRINGS[lang][k]
      expect(v, k).toBeTruthy()
      expect(holes(v), k).toEqual(holes(STRINGS.en[k]))
    }
  })

  it('Hindi never uses the informal tu/tum', () => {
    for (const v of Object.values(STRINGS.hi)) expect(v).not.toMatch(/(^|\s)(तू|तुम|तुम्हारा|तुम्हें)(\s|$)/)
  })
})

describe('wristband metrics', () => {
  it('gives every sample parent a full set of watch readings in healthy ranges', () => {
    const m = stateAt('18:00').wearable.metrics
    expect(m.spo2).toBeGreaterThanOrEqual(95)
    expect(m.spo2).toBeLessThanOrEqual(98)
    expect(m.restingHr).toBeGreaterThanOrEqual(64)
    expect(m.sleep.minutes).toBeGreaterThan(m.sleep.deepMin + m.sleep.remMin)
    expect(m.sleep.wake).toMatch(/^0[5-7]:\d\d$/)
  })

  it('keeps one night the same across reloads of the same day', () => {
    expect(stateAt('09:00').wearable.metrics.sleep).toEqual(stateAt('20:00').wearable.metrics.sleep)
  })

  it('works out the activity from the steps', () => {
    const s = stateAt('18:00')
    const m = s.wearable.metrics
    expect(s.wearable.steps).toBeGreaterThan(0)
    expect(m.move.now).toBe(Math.round(s.wearable.steps * 0.04))
    expect(m.distanceKm).toBeCloseTo(s.wearable.steps * 0.00055, 2)
    expect(m.stand.now).toBeLessThanOrEqual(m.stand.goal)
  })
})
