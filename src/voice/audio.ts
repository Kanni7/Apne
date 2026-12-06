/* One shared AudioContext for the microphone meter and Aashna's voice. Browsers only allow sound after a tap, so the
   first call must come from a tap handler (tapping Aashna does that). */
let ctx: AudioContext | null = null

export function audioContext(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Root-mean-square loudness of one buffer of samples, 0..1. */
export function rms(samples: Float32Array): number {
  let sum = 0
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / samples.length)
}
