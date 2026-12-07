import { describe, expect, it } from 'vitest'
import { createSampleState } from '../state/sample'
import { changed, cleanCode, decode, encode, newCode, newFamilyId, showCode, SYNCED } from './wire'

const state = createSampleState(new Date(2026, 11, 5, 12, 0))

describe('two-phone sync wire', () => {
  it('sends every shared part and gets the same state back', () => {
    const wire = encode(state)
    expect(Object.keys(wire).sort()).toEqual([...SYNCED].sort())
    const back = decode(wire)
    for (const k of SYNCED) expect(back[k]).toEqual(state[k])
  })

  it('keeps empty lists and nothing-values that Firebase itself would drop', () => {
    const s = { ...state, alerts: [], fallCheck: null }
    const back = decode(encode(s))
    expect(back.alerts).toEqual([])
    expect(back.fallCheck).toBeNull()
  })

  it('finds only the parts that changed', () => {
    const known = encode(state)
    const next = encode({ ...state, sharing: { ...state.sharing, chats: true } })
    expect(changed(known, next)).toEqual(['sharing'])
    expect(changed({}, known)).toHaveLength(SYNCED.length)
  })

  it('ignores a damaged part instead of breaking', () => {
    const back = decode({ medicines: '{not json', sharing: JSON.stringify(state.sharing), other: 'x' })
    expect(back.medicines).toBeUndefined()
    expect(back.sharing).toEqual(state.sharing)
    expect(decode(null)).toEqual({})
  })

  it('makes codes and ids of the right shape', () => {
    expect(newCode()).toMatch(/^\d{6}$/)
    expect(newFamilyId()).toMatch(/^[a-z2-9]{20}$/)
    expect(showCode('482913')).toBe('482 913')
    expect(cleanCode(' 482-913 ')).toBe('482913')
  })
})
