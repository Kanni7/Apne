import { afterEach, describe, expect, it, vi } from 'vitest'
import { audioContext } from '../voice/audio'
import { CLIP_CUES, playClipCue, stopClipCues } from './sounds'

vi.mock('../voice/audio', () => ({ audioContext: vi.fn() }))
afterEach(() => {
  stopClipCues()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function mockAudio() {
  const tones: {
    type: OscillatorType
    frequency: {
      value: number
      setValueAtTime: ReturnType<typeof vi.fn>
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>
    }
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    onended?: () => void
  }[] = []
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } })
  vi.mocked(audioContext).mockReturnValue({
    currentTime: 0,
    destination: {},
    createOscillator: () => {
      const tone = {
        type: 'sine' as OscillatorType,
        frequency: {
          value: 0,
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }
      tones.push(tone)
      return tone
    },
    createGain: () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    }),
  } as unknown as AudioContext)
  return tones
}

describe('clip sounds', () => {
  it('plays distinct clip cues and interrupts the help pattern when cancelled', () => {
    const tones = mockAudio()

    playClipCue('help')
    const help = [...tones]
    expect(help.map(t => t.frequency.value)).toEqual([620, 620, 620])
    expect(help.every(t => t.type === 'triangle')).toBe(true)

    playClipCue('cancel')
    for (const tone of help) expect(tone.stop).toHaveBeenLastCalledWith()
    expect(tones.slice(3).map(t => t.frequency.value)).toEqual([500, 360])

    playClipCue('acknowledged')
    expect(tones.slice(5).map(t => t.frequency.value)).toEqual([440, 550, 660])
  })

  it('plays every registered beep type with its waveform and pitch glides', () => {
    const tones = mockAudio()

    for (const cue of CLIP_CUES) {
      const before = tones.length
      playClipCue(cue.id)
      const created = tones.slice(before)
      expect(created.length).toBe(cue.notes.length)
      expect(created.every(t => t.type === cue.wave)).toBe(true)
    }

    // Talk has a rising pitch glide on its first chirp; lowBattery has a descending droop on its last tone.
    const talkStart = tones.findIndex(t => t.frequency.value === 520)
    expect(talkStart).toBeGreaterThan(-1)
    expect(tones[talkStart].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(660, expect.any(Number))

    const lowBatLast = tones.findIndex(t => t.frequency.value === 294)
    expect(lowBatLast).toBeGreaterThan(-1)
    expect(tones[lowBatLast].frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(220, expect.any(Number))
  })

  it('stays silent when the tab is hidden or the user has not interacted yet', () => {
    mockAudio()
    vi.stubGlobal('document', { hidden: true })
    playClipCue('sos')
    expect(audioContext).not.toHaveBeenCalled()

    vi.stubGlobal('document', { hidden: false })
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
    playClipCue('fall')
    expect(audioContext).not.toHaveBeenCalled()
  })
})
