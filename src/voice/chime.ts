/* A soft three-note bell for reminders, made with Web Audio (no sound file). Loud enough to notice, gentle enough
   not to startle. Browsers allow sound only after the first touch on the page; before that it stays silent. */
import { audioContext } from './audio'

export function chime(): Promise<void> {
  try {
    const ac = audioContext()
    if (ac.state !== 'running') return Promise.resolve()
    const start = ac.currentTime + 0.05
    const notes = [659.25, 783.99, 1046.5] // E5, G5, C6
    for (const [i, f] of notes.entries()) {
      const t = start + i * 0.32
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
      osc.connect(gain)
      gain.connect(ac.destination)
      osc.start(t)
      osc.stop(t + 1.2)
    }
    return new Promise((r) => setTimeout(r, (0.05 + 2 * 0.32 + 1.2) * 1000))
  } catch {
    return Promise.resolve()
  }
}
