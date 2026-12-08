/* The family is told which device noticed something: the APNE Clip at her waist, or the watch she already owns. */
import { describe, expect, it } from 'vitest'
import { createSampleState } from '../state/sample'
import { eventView, noticeSource } from './shared'

describe('where a health notice comes from', () => {
  it('walking steadiness is the clip, heart and oxygen are her watch', () => {
    expect(noticeSource('steadiness_low')).toBe('Clip')
    expect(noticeSource('spo2_low')).toBe('Her watch')
    expect(noticeSource('rhythm_irregular')).toBe('Her watch')
  })

  it('says so in the family timeline, and calls the connection the clip', () => {
    const s = createSampleState(new Date())
    expect(eventView({ id: 'a', at: 0, kind: 'health', notice: 'spo2_low', value: '89%' }, s).text).toBe('Her watch: Low blood oxygen (89%)')
    expect(eventView({ id: 'b', at: 0, kind: 'health', notice: 'steadiness_low', value: 'low' }, s).text).toMatch(/^Clip: Walking steadiness/)
    expect(eventView({ id: 'c', at: 0, kind: 'wristband', connected: true }, s).text).toBe('Clip connected')
  })
})
