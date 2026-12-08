import { audioContext } from '../voice/audio'

export type ClipCue =
  | 'help'
  | 'cancel'
  | 'acknowledged'
  | 'talk'
  | 'confirm'
  | 'fall'
  | 'sos'
  | 'findme'
  | 'reminder'
  | 'lowBattery'
  | 'connected'
  | 'disconnected'

// [hz, onsetSec, durationSec, endHz?]
type ClipNote = readonly [number, number, number, number?]

export interface ClipCueSpec {
  readonly id: ClipCue
  readonly label: string
  readonly description: string
  readonly wave: OscillatorType
  readonly gain: number
  readonly notes: readonly ClipNote[]
}

// Short attack/release envelopes keep every tone click-free while varied waveforms and rhythms tell alerts apart.
const specs: Record<ClipCue, Omit<ClipCueSpec, 'id'>> = {
  help: {
    label: 'Help pressed',
    description: 'Triple urgent pulse (triangle)',
    wave: 'triangle',
    gain: 0.13,
    notes: [[620, 0, .11], [620, .19, .11], [620, .38, .11]],
  },
  cancel: {
    label: 'Help cancelled',
    description: 'Descending two-tone relief (sine)',
    wave: 'sine',
    gain: 0.12,
    notes: [[500, 0, .10], [360, .13, .16]],
  },
  acknowledged: {
    label: 'Family acknowledged',
    description: 'Warm ascending chime (sine)',
    wave: 'sine',
    gain: 0.13,
    notes: [[440, 0, .13], [550, .16, .13], [660, .32, .23]],
  },
  talk: {
    label: 'Talk pressed',
    description: 'Quick rising chirp (sine)',
    wave: 'sine',
    gain: 0.11,
    notes: [[520, 0, .06, 660], [740, .08, .09]],
  },
  confirm: {
    label: 'Yes / Confirmed',
    description: 'Crisp positive double-beep (triangle)',
    wave: 'triangle',
    gain: 0.11,
    notes: [[587, 0, .07], [880, .09, .13]],
  },
  fall: {
    label: 'Fall detected',
    description: 'Alternating warning buzzer (square)',
    wave: 'square',
    gain: 0.055,
    notes: [[740, 0, .11], [520, .14, .11], [740, .28, .11], [520, .42, .15]],
  },
  sos: {
    label: 'SOS alert sent',
    description: 'Rapid emergency piezo beacon (square)',
    wave: 'square',
    gain: 0.065,
    notes: [[880, 0, .08], [880, .13, .08], [880, .26, .08], [880, .41, .28]],
  },
  findme: {
    label: 'Find-me beacon',
    description: 'Resonant locator ping (sine)',
    wave: 'sine',
    gain: 0.15,
    notes: [[784, 0, .16], [1046, .22, .26], [784, .56, .16], [1046, .78, .28]],
  },
  reminder: {
    label: 'Gentle reminder',
    description: 'Soft double-bell nudge (sine)',
    wave: 'sine',
    gain: 0.11,
    notes: [[523, 0, .11], [659, .16, .19]],
  },
  lowBattery: {
    label: 'Low battery',
    description: 'Descending power-low buzz (sawtooth)',
    wave: 'sawtooth',
    gain: 0.055,
    notes: [[440, 0, .09], [370, .12, .09], [294, .24, .20, 220]],
  },
  connected: {
    label: 'Clip connected',
    description: 'Ascending pairing blip (sine)',
    wave: 'sine',
    gain: 0.09,
    notes: [[480, 0, .06], [720, .08, .10]],
  },
  disconnected: {
    label: 'Clip disconnected',
    description: 'Descending unlink blip (triangle)',
    wave: 'triangle',
    gain: 0.09,
    notes: [[540, 0, .07], [340, .10, .12]],
  },
}

export const CLIP_CUES: readonly ClipCueSpec[] = (Object.keys(specs) as ClipCue[]).map(id => ({
  id,
  ...specs[id],
}))

let active: OscillatorNode[] = []

export function stopClipCues() {
  // A newer response supersedes any remaining notes from the previous one.
  for (const old of active) {
    try {
      old.stop()
    } catch {
      // Oscillator may already be stopped.
    }
  }
  active = []
}

export function playClipCue(cue: ClipCue) {
  if (document.hidden || navigator.userActivation?.hasBeenActive === false) return
  try {
    const ac = audioContext()
    const spec = specs[cue]
    stopClipCues()
    for (const [hz, offset, duration, endHz] of spec.notes) {
      const tone = ac.createOscillator()
      const gain = ac.createGain()
      const start = ac.currentTime + .01 + offset
      tone.type = spec.wave
      tone.frequency.value = hz
      if (endHz && typeof tone.frequency.setValueAtTime === 'function' && typeof tone.frequency.exponentialRampToValueAtTime === 'function') {
        tone.frequency.setValueAtTime(hz, start)
        tone.frequency.exponentialRampToValueAtTime(endHz, start + duration)
      }
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(spec.gain, start + .012)
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration)
      tone.connect(gain)
      gain.connect(ac.destination)
      tone.onended = () => {
        tone.disconnect()
        gain.disconnect()
        active = active.filter(node => node !== tone)
      }
      active.push(tone)
      tone.start(start)
      tone.stop(start + duration + .01)
    }
  } catch {
    // Audio may be unavailable. The clip controls and visual feedback still work.
  }
}

let clickNoise: AudioBuffer | null = null

/** The key's own mechanical sound, separate from the clip's beeps: a crisp snap with a soft "thock" as the dome
    switch gives way, and a lighter tick as it springs back. Quiet, and it never cuts off a beep. */
export function playClipClick(phase: 'down' | 'up') {
  if (document.hidden || navigator.userActivation?.hasBeenActive === false) return
  try {
    const ac = audioContext()
    const start = ac.currentTime + .002
    if (!clickNoise) {
      clickNoise = ac.createBuffer(1, Math.round(ac.sampleRate * .03), ac.sampleRate)
      const data = clickNoise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .0035))
    }
    const snap = ac.createBufferSource()
    snap.buffer = clickNoise
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = phase === 'down' ? 2600 : 4200
    band.Q.value = 1.4
    const snapGain = ac.createGain()
    snapGain.gain.value = phase === 'down' ? .22 : .1
    snap.connect(band).connect(snapGain).connect(ac.destination)
    snap.onended = () => { snap.disconnect(); band.disconnect(); snapGain.disconnect() }
    snap.start(start)
    if (phase === 'down') {
      const body = ac.createOscillator()
      const bodyGain = ac.createGain()
      body.type = 'sine'
      body.frequency.setValueAtTime(190, start)
      body.frequency.exponentialRampToValueAtTime(95, start + .035)
      bodyGain.gain.setValueAtTime(0, start)
      bodyGain.gain.linearRampToValueAtTime(.07, start + .003)
      bodyGain.gain.exponentialRampToValueAtTime(.0001, start + .045)
      body.connect(bodyGain).connect(ac.destination)
      body.onended = () => { body.disconnect(); bodyGain.disconnect() }
      body.start(start)
      body.stop(start + .05)
    }
  } catch {
    // Audio may be unavailable; the key still moves.
  }
}
