import { describe, expect, it } from 'vitest'
import { createSampleState } from '../state/sample'
import { dosesForDay } from '../state/selectors'
import type { AppState } from '../state/types'
import { ringing } from './alarm'

const at = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2026, 11, 5, h, m)
}
const fresh: AppState = { ...createSampleState(at('06:00')), doseLogs: {} }
const none = { snoozed: {}, forced: [] as string[] }
const names = (hhmm: string, alarm = none, s = fresh) => ringing(dosesForDay(s, at(hhmm)), alarm, at(hhmm).getTime()).map((d) => `${d.med.name} ${d.slot.time}`)

describe('medicine reminders', () => {
  it('rings from the dose time until its hour is over', () => {
    expect(names('07:59')).toEqual([])
    expect(names('08:00')).toEqual(['Telma 40 08:00'])
    expect(names('08:45')).toContain('Telma 40 08:00')
    expect(names('09:01')).not.toContain('Telma 40 08:00')
  })

  it('rings for every medicine due at the same time', () => {
    expect(names('08:31').length).toBeGreaterThanOrEqual(2)
  })

  it('stops once taken', () => {
    const d = dosesForDay(fresh, at('08:05')).find((x) => x.med.id === 'telma')!
    const taken = { ...fresh, doseLogs: { [d.key]: { status: 'taken' as const, at: 0, by: 'elder' as const } } }
    expect(names('08:05', none, taken)).toEqual([])
  })

  it('waits while snoozed, then rings again', () => {
    const key = dosesForDay(fresh, at('08:00')).find((x) => x.med.id === 'telma')!.key
    const alarm = { snoozed: { [key]: at('08:10').getTime() }, forced: [] }
    expect(names('08:05', alarm)).toEqual([])
    expect(names('08:10', alarm)).toEqual(['Telma 40 08:00'])
  })

  it('rings a later dose now when the presenter asks', () => {
    const later = dosesForDay(fresh, at('06:00')).find((x) => x.status === 'upcoming')!
    expect(names('06:00', { snoozed: {}, forced: [later.key] })).toEqual([`${later.med.name} ${later.slot.time}`])
  })
})
