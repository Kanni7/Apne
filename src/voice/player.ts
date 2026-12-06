/* Plays Aashna's voice through Web Audio and reports its loudness, so her body pulses with her own speech.
   Phase 6 inserts the personal hearing filters between the source and the speaker here. */
import { audioContext, rms } from './audio'

export interface Playback {
  done: Promise<void>
  stop(): void
}

export async function play(data: ArrayBuffer, onLevel: (level: number) => void): Promise<Playback> {
  const ac = audioContext()
  const buffer = await ac.decodeAudioData(data)
  const source = ac.createBufferSource()
  source.buffer = buffer
  const analyser = ac.createAnalyser()
  analyser.fftSize = 512
  source.connect(analyser)
  analyser.connect(ac.destination)
  const samples = new Float32Array(analyser.fftSize)
  const timer = window.setInterval(() => {
    analyser.getFloatTimeDomainData(samples)
    onLevel(Math.min(1, rms(samples) * 5))
  }, 50)

  const done = new Promise<void>((resolve) => {
    source.onended = () => {
      clearInterval(timer)
      analyser.disconnect()
      onLevel(0)
      resolve()
    }
  })
  source.start()
  return {
    done,
    stop: () => {
      try {
        source.stop()
      } catch {
        /* already finished */
      }
    },
  }
}
