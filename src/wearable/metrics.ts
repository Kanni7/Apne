/* Invented smartwatch readings for the sample parent: a woman in her seventies with blood pressure and sugar, who
   walks a little every morning and evening. Numbers stay in healthy ranges for her age; nothing here is real. */
import type { WatchMetrics } from '../state/types'

/** A repeatable 0..1 number from a day and a salt, so one day's sleep doesn't change on every reload. */
function dayRandom(day: Date, salt: number): number {
  const seed = day.getFullYear() * 400 + day.getMonth() * 32 + day.getDate() + salt * 7919
  const x = Math.sin(seed) * 10_000
  return x - Math.floor(x)
}

const between = (r: number, lo: number, hi: number) => lo + r * (hi - lo)
const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min) % 60).padStart(2, '0')}`

/** Move, Exercise, Stand and distance, worked out from today's steps and the time of day. */
export function activityFromSteps(steps: number, now: Date): Pick<WatchMetrics, 'distanceKm' | 'move' | 'exercise' | 'stand'> {
  // An older woman's stride is about 55 cm; about 4 active kcal per 100 steps; about one brisk minute per 260 steps.
  const awakeHours = Math.max(0, Math.min(now.getHours(), 22) - 6)
  return {
    distanceKm: Math.round(steps * 0.055) / 100,
    move: { now: Math.round(steps * 0.04), goal: 250 },
    exercise: { now: Math.floor(steps / 260), goal: 30 },
    // She stands in most waking hours, missing one now and then (the afternoon rest).
    stand: { now: Math.max(0, awakeHours - (awakeHours >= 8 ? 2 : awakeHours >= 3 ? 1 : 0)), goal: 12 },
  }
}

/** Readings taken once a day (overnight) and the first spot readings of the day. */
export function dailyMetrics(now: Date): Omit<WatchMetrics, 'distanceKm' | 'move' | 'exercise' | 'stand'> {
  const r = (salt: number) => dayRandom(now, salt)
  const bed = between(r(1), 22 * 60 + 10, 23 * 60 + 5)
  const minutes = Math.round(between(r(2), 380, 445))
  return {
    spo2: Math.round(between(r(3), 95, 98)),
    restingHr: Math.round(between(r(4), 64, 70)),
    hrv: Math.round(between(r(5), 24, 34)),
    respiratoryRate: Math.round(between(r(6), 14, 17) * 10) / 10,
    wristTempDelta: Math.round(between(r(7), -0.3, 0.3) * 10) / 10,
    rhythmRegular: true,
    steadiness: 'ok',
    noiseDb: Math.round(between(r(8), 42, 55)),
    sleep: {
      minutes,
      deepMin: Math.round(minutes * between(r(9), 0.11, 0.16)),
      remMin: Math.round(minutes * between(r(10), 0.17, 0.22)),
      awakenings: Math.round(between(r(11), 1, 3)),
      bedtime: hhmm(bed),
      // 15–30 minutes awake in the night on top of the sleep itself
      wake: hhmm(bed + minutes + between(r(12), 15, 30)),
    },
  }
}

export function sampleMetrics(now: Date, steps: number): WatchMetrics {
  return { ...dailyMetrics(now), ...activityFromSteps(steps, now) }
}
