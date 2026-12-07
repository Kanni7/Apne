import { describe, expect, it } from 'vitest'
import { createSampleState } from '../state/sample'
import { wellbeing } from '../state/selectors'
import type { HealthNotice, WatchMetrics } from '../state/types'
import { newNotices, openNotices, QUIET_MS, troubleIn, unansweredNotices } from './health'

const now = new Date(2026, 11, 7, 11, 0)
const base = createSampleState(now)
const fine: WatchMetrics = { ...base.wearable.metrics, spo2: 97, rhythmRegular: true, steadiness: 'ok' }
const n = (kind: HealthNotice['kind'], at: number, extra: Partial<HealthNotice> = {}): HealthNotice => ({ id: kind + at, kind, at, value: '', ...extra })

describe('wristband notices', () => {
  it('finds nothing in normal readings', () => {
    expect(troubleIn(fine)).toEqual([])
  })

  it('notices low oxygen, an uneven rhythm and unsteady walking', () => {
    expect(troubleIn({ ...fine, spo2: 92 })).toEqual([])
    expect(troubleIn({ ...fine, spo2: 89 })).toEqual([{ kind: 'spo2_low', value: '89%' }])
    expect(troubleIn({ ...fine, rhythmRegular: false }).map((t) => t.kind)).toEqual(['rhythm_irregular'])
    expect(troubleIn({ ...fine, steadiness: 'very_low' })).toEqual([{ kind: 'steadiness_low', value: 'very low' }])
  })

  it('does not raise the same notice again for a few hours', () => {
    const t = now.getTime()
    const low = { ...fine, spo2: 89 }
    expect(newNotices(low, [n('spo2_low', t - 60_000)], t)).toEqual([])
    expect(newNotices(low, [n('spo2_low', t - QUIET_MS - 1)], t)).toHaveLength(1)
    expect(newNotices(low, [n('rhythm_irregular', t - 60_000)], t)).toHaveLength(1)
  })

  it('shows a notice to the family until someone has seen it', () => {
    const t = now.getTime()
    expect(openNotices([n('spo2_low', t - 60_000)], t)).toHaveLength(1)
    expect(openNotices([n('spo2_low', t - 60_000, { seenBy: 'Priya' })], t)).toHaveLength(0)
  })

  it('asks her only once, and not about old notices', () => {
    const t = now.getTime()
    expect(unansweredNotices([n('spo2_low', t - 60_000)], t)).toHaveLength(1)
    expect(unansweredNotices([n('spo2_low', t - 60_000, { her: 'ok' })], t)).toHaveLength(0)
    expect(unansweredNotices([n('spo2_low', t - 2 * 3_600_000)], t)).toHaveLength(0)
  })

  it('turns the family status to "needs attention", unless she keeps the wristband private', () => {
    const s = { ...base, alerts: [], doseLogs: {}, medicines: [], notices: [n('spo2_low', now.getTime() - 60_000)] }
    expect(wellbeing(s, now).level).toBe('attention')
    expect(wellbeing({ ...s, sharing: { ...s.sharing, wristband: false } }, now).level).toBe('good')
  })
})
