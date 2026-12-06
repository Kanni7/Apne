/* "Hi Aashna": hearing her call Aashna by name, on the phone itself. Nothing leaves the phone while it listens.
   How: once, she says "Hi Aashna" three times, in her own voice and her own way. While the app is open, the
   microphone is turned into sound fingerprints (MFCCs, one every 10 ms) and her samples are slid along them
   (subsequence dynamic time warping, which forgives saying it faster or slower). A match close enough to her samples
   wakes Aashna. Room noise is measured all the time, and whatever lies below it (relative to how loud she is
   speaking) is ignored in her samples and in the microphone alike, so a fan, a far-off TV or calling from across the
   room does not push her voice away from her samples.
   Pure and self-contained, so it is tuned and tested on recorded speech. */

export const WAKE_RATE = 16_000
const WIN = 400 // 25 ms
const HOP = 160 // 10 ms: one frame every 10 ms
const NFFT = 512
const MELS = 26
const CEPS = 12
const LIFTER = 22
const DELTA_WEIGHT = 1.5

export interface Frame {
  /** loudness in 26 bands, low to high (log mel energies) */
  mel: Float32Array
  /** overall loudness */
  energy: number
}

/* ---------- from sound to bands ---------- */

const hamming = Float32Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WIN - 1)))
const melOf = (hz: number) => 2595 * Math.log10(1 + hz / 700)
const hzOf = (m: number) => 700 * (10 ** (m / 2595) - 1)

const FILTERS = (() => {
  const lo = melOf(60)
  const hi = melOf(7600)
  const bins = Array.from({ length: MELS + 2 }, (_, i) => (hzOf(lo + ((hi - lo) * i) / (MELS + 1)) * NFFT) / WAKE_RATE)
  return Array.from({ length: MELS }, (_, m) => {
    const [a, b, c] = [bins[m], bins[m + 1], bins[m + 2]]
    const from = Math.ceil(a)
    const to = Math.max(from, Math.floor(c))
    const weights = new Float32Array(to - from + 1)
    for (let k = from; k <= to; k++) weights[k - from] = Math.max(0, k <= b ? (k - a) / (b - a) : (c - k) / (c - b))
    if (!weights.some((w) => w > 0)) weights[Math.min(weights.length - 1, Math.max(0, Math.round(b) - from))] = 1
    return { from, weights }
  })
})()

const REV = (() => {
  const bits = Math.log2(NFFT)
  return Uint16Array.from({ length: NFFT }, (_, i) => {
    let r = 0
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b)
    return r
  })
})()
const COS = Float64Array.from({ length: NFFT / 2 }, (_, i) => Math.cos((-2 * Math.PI * i) / NFFT))
const SIN = Float64Array.from({ length: NFFT / 2 }, (_, i) => Math.sin((-2 * Math.PI * i) / NFFT))
const re = new Float64Array(NFFT)
const im = new Float64Array(NFFT)

function analyse(samples: Float32Array, raw: Float32Array, at: number): Frame {
  let sum = 0
  re.fill(0)
  im.fill(0)
  for (let i = 0; i < WIN; i++) {
    sum += raw[at + i] * raw[at + i]
    re[REV[i]] = samples[at + i] * hamming[i]
  }
  for (let size = 2; size <= NFFT; size *= 2) {
    const half = size / 2
    const step = NFFT / size
    for (let start = 0; start < NFFT; start += size)
      for (let k = 0; k < half; k++) {
        const wr = COS[k * step]
        const wi = SIN[k * step]
        const j = start + k + half
        const tr = re[j] * wr - im[j] * wi
        const ti = re[j] * wi + im[j] * wr
        re[j] = re[start + k] - tr
        im[j] = im[start + k] - ti
        re[start + k] += tr
        im[start + k] += ti
      }
  }
  const mel = new Float32Array(MELS)
  for (let m = 0; m < MELS; m++) {
    const { from, weights } = FILTERS[m]
    let e = 0
    for (let k = 0; k < weights.length; k++) e += weights[k] * (re[from + k] ** 2 + im[from + k] ** 2)
    mel[m] = Math.log(e + 1e-9)
  }
  return { mel, energy: Math.sqrt(sum / WIN) }
}

/** Turns 16 kHz sound into one frame every 10 ms, as it arrives. Frame k covers samples k·160 … k·160+400. */
export function createFeatures() {
  let pending = new Float32Array(0)
  let pendingRaw = new Float32Array(0)
  let last = 0
  return {
    push(samples: Float32Array): Frame[] {
      const merged = new Float32Array(pending.length + samples.length)
      const raw = new Float32Array(pending.length + samples.length)
      merged.set(pending)
      raw.set(pendingRaw)
      raw.set(samples, pending.length)
      for (let i = 0; i < samples.length; i++) {
        // pre-emphasis: lifts the consonants, which carry most of what tells words apart
        merged[pending.length + i] = samples[i] - 0.97 * last
        last = samples[i]
      }
      const out: Frame[] = []
      let at = 0
      for (; at + WIN <= merged.length; at += HOP) out.push(analyse(merged, raw, at))
      pending = merged.slice(at)
      pendingRaw = raw.slice(at)
      return out
    },
  }
}

export function featuresOf(samples: Float32Array): Frame[] {
  return createFeatures().push(samples)
}

/** The sample (at 16 kHz) where frame k ends. */
export const frameEnd = (k: number) => k * HOP + WIN

/* ---------- noise and speech ---------- */

/** Follows the room's background loudness; a frame clearly above it is speech. */
export function createLoudness() {
  let floor = -1
  return (energy: number): boolean => {
    if (floor < 0) floor = energy
    else if (energy < floor) floor = 0.7 * floor + 0.3 * energy
    else floor = Math.min(energy, floor * 1.002 + 1e-6)
    return energy > Math.max(0.003, floor * 3)
  }
}

/** How loud a frame is overall, in the same units as the bands. */
const levelOf = (mel: ArrayLike<number>) => {
  let s = 0
  for (let m = 0; m < MELS; m++) s += mel[m]
  return s / MELS
}

/** The room's noise in each band, learnt from the frames where nobody speaks. */
function createNoise() {
  const level = new Float32Array(MELS)
  let n = 0
  return {
    learn(mel: Float32Array) {
      const a = n < 20 ? 1 / (n + 1) : 0.03
      n++
      for (let m = 0; m < MELS; m++) level[m] += a * (mel[m] - level[m])
    },
    /** the noise in each band, once it has heard enough of the room */
    floor(): Float32Array | null {
      return n < 10 ? null : level
    },
  }
}

/** The noise in a recorded sample: its quietest quarter. */
function noiseOf(frames: Frame[]): Float32Array {
  const quiet = [...frames].sort((a, b) => a.energy - b.energy).slice(0, Math.max(5, Math.floor(frames.length / 4)))
  const floor = new Float32Array(MELS)
  for (const f of quiet) for (let m = 0; m < MELS; m++) floor[m] += f.mel[m] / quiet.length
  return floor
}

const higher = (a: ArrayLike<number>, b: ArrayLike<number>) => Float32Array.from({ length: MELS }, (_, m) => Math.max(a[m], b[m]))

/* ---------- fingerprints ---------- */

const DCT = Array.from({ length: CEPS }, (_, i) => {
  const c = i + 1 // c0 (overall loudness) is left out, so a louder or softer voice matches the same
  const lift = 1 + (LIFTER / 2) * Math.sin((Math.PI * c) / LIFTER)
  return Float64Array.from({ length: MELS }, (_, m) => (lift * Math.cos((Math.PI * c * (m + 0.5)) / MELS)) / MELS)
})

/** Cepstra of a frame, with its bands taken relative to her speaking level and floored at `floor`. */
function cepstra(mel: ArrayLike<number>, level: number, floor: ArrayLike<number>): Float32Array {
  const c = new Float32Array(CEPS)
  for (let i = 0; i < CEPS; i++) {
    let s = 0
    for (let m = 0; m < MELS; m++) s += DCT[i][m] * Math.max(mel[m] - level, floor[m])
    c[i] = s
  }
  return c
}

/** A fingerprint: the cepstra of a frame and how they are changing (from the two frames on each side). */
function fingerprint(a: Float32Array, b: Float32Array, mid: Float32Array, d: Float32Array, e: Float32Array): Float32Array {
  const v = new Float32Array(CEPS * 2)
  for (let i = 0; i < CEPS; i++) {
    v[i] = mid[i]
    v[CEPS + i] = (DELTA_WEIGHT * (d[i] - b[i] + 2 * (e[i] - a[i]))) / 10
  }
  return v
}

/** Fingerprints of a whole sample spoken at `level`, ignoring what lies below `floor` (relative to the level). */
function fingerprints(mels: ArrayLike<number>[], level: number, floor: ArrayLike<number>): Float32Array[] {
  const c = mels.map((m) => cepstra(m, level, floor))
  const at = (i: number) => c[Math.max(0, Math.min(c.length - 1, i))]
  return c.map((_, i) => fingerprint(at(i - 2), at(i - 1), c[i], at(i + 1), at(i + 2)))
}

/* ---------- matching ---------- */

export interface WakeModel {
  /** her samples, as band loudness (26 numbers per 10 ms) */
  templates: number[][][]
  /** how loud each sample was */
  levels: number[]
  /** the noise while she recorded them */
  floor: number[]
  /** how far from her samples still counts as her calling */
  threshold: number
}

export interface WakeHit {
  /** frames (10 ms each) where "Hi Aashna" started and ended */
  start: number
  end: number
  /** distance from her samples; lower is closer */
  score: number
}

const MIN_FRAMES = 30 // 0.3 s
const MAX_FRAMES = 250 // 2.5 s
/** How much further than her samples are from each other a call may be and still count. */
export const MARGIN = 1.3
/** Never stricter than this: someone who says it three times almost identically would otherwise rarely wake her.
    (In tuning, her calls came within about 1.9–2.7 of her samples and look-alikes such as "Hi Aarna" no closer
    than about 3.2. It leans towards waking: a false wake only costs a chime, as her name is checked in the words
    before Aashna acts.) */
const MIN_THRESHOLD = 2.4
/** Wait this long after the best match for a better one, then answer. */
const SETTLE = 12 // 120 ms

function dist(a: Float32Array, b: Float32Array) {
  let s = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    s += d * d
  }
  return Math.sqrt(s)
}

/** Subsequence DTW over a stream, one frame at a time, for one sample: where in the recent sound does the whole
    sample fit best, and how well. Each cell keeps the path's total distance, its length and where it began. */
function createTrack(first: Float32Array[]) {
  let template = first
  const m = template.length
  let D = new Float64Array(m + 1).fill(Infinity)
  let L = new Float64Array(m + 1)
  let S = new Float64Array(m + 1)
  let nD = new Float64Array(m + 1)
  let nL = new Float64Array(m + 1)
  let nS = new Float64Array(m + 1)
  D[0] = 0
  return {
    /** The best length-normalised distance of a path that covers the whole sample and ends at frame t. */
    push(v: Float32Array, t: number): { score: number; start: number } {
      nD[0] = 0
      nL[0] = 0
      nS[0] = t
      for (let i = 1; i <= m; i++) {
        const d = dist(v, template[i - 1])
        // three ways in: both move on, the stream stretches (said slower), the sample stretches (said faster)
        let bD = D[i - 1]
        let bL = L[i - 1]
        let bS = i === 1 ? t : S[i - 1]
        let best = (bD + d) / (bL + 1)
        const up = (D[i] + d) / (L[i] + 1)
        if (up < best) {
          best = up
          bD = D[i]
          bL = L[i]
          bS = S[i]
        }
        if ((nD[i - 1] + d) / (nL[i - 1] + 1) < best) {
          bD = nD[i - 1]
          bL = nL[i - 1]
          bS = nS[i - 1]
        }
        nD[i] = bD + d
        nL[i] = bL + 1
        nS[i] = bS
      }
      ;[D, nD] = [nD, D]
      ;[L, nL] = [nL, L]
      ;[S, nS] = [nS, S]
      const span = t - S[m] + 1
      // A match must take a sensible time: between half and twice as long as her sample.
      return { score: span >= m * 0.5 && span <= m * 2 ? D[m] / L[m] : Infinity, start: S[m] }
    },
    /** Same sample, measured afresh against changed noise; the matching under way carries on. */
    set(next: Float32Array[]) {
      template = next
    },
  }
}

const shift = (a: ArrayLike<number>, by: number) => Float32Array.from({ length: MELS }, (_, m) => a[m] + by)

/** Listens frame by frame for her samples; returns a hit once, shortly after she finishes saying it. */
export function createSpotter(model: WakeModel, threshold = model.threshold) {
  const isSpeech = createLoudness()
  const noise = createNoise()
  const RING = 1024
  const speech = new Uint8Array(RING)
  const recent: Float32Array[] = []
  // Everything is measured relative to her speaking level. Her samples ignore what was below the noise then; the
  // microphone ignores what is below the noise now. Both use whichever of the two is higher, so they stay comparable.
  const then = model.templates.map((_, i) => shift(model.floor, -model.levels[i])).reduce((a, b) => higher(a, b))
  let level = model.levels.reduce((a, b) => a + b, 0) / model.levels.length
  let floor = then
  const prints = () => model.templates.map((t, i) => fingerprints(t, model.levels[i], floor))
  const tracks = prints().map(createTrack)
  let k = -1 // the newest frame
  let pending: WakeHit | null = null
  let waited = 0
  let quietUntil = -1
  let closest = Infinity

  const speechShare = (from: number, to: number) => {
    let n = 0
    for (let i = from; i <= to; i++) n += speech[i % RING]
    return n / Math.max(1, to - from + 1)
  }

  /** The room got noisier or she spoke softer (or the reverse): re-measure her samples the same way. */
  const refloor = () => {
    const room = noise.floor()
    const next = room ? higher(then, shift(room, -level)) : then
    let drift = 0
    for (let m = 0; m < MELS; m++) drift += Math.abs(next[m] - floor[m]) / MELS
    if (drift < 0.25) return
    floor = next
    prints().forEach((p, i) => tracks[i].set(p))
  }

  return {
    push(frame: Frame): WakeHit | null {
      k++
      const loud = isSpeech(frame.energy)
      speech[k % RING] = loud ? 1 : 0
      if (loud) level += 0.08 * (levelOf(frame.mel) - level)
      else noise.learn(frame.mel)
      refloor()
      // The fingerprint of frame k-2 is ready once frame k is here.
      const c = cepstra(frame.mel, level, floor)
      if (!recent.length) recent.push(c, c)
      recent.push(c)
      if (recent.length > 5) recent.shift()
      if (recent.length < 5) return null
      const t = k - 2
      const v = fingerprint(recent[0], recent[1], recent[2], recent[3], recent[4])
      const results = tracks.map((tr) => tr.push(v, t))
      // The second-closest sample decides, so one chance resemblance is not enough.
      const order = results.map((r, i) => [r.score, i] as const).sort((a, b) => a[0] - b[0])
      const [score, which] = order.length > 1 ? order[1] : order[0]
      if (t < quietUntil) return null
      closest = Math.min(closest, score / model.threshold)
      if (score < threshold && (!pending || score < pending.score)) {
        pending = { start: results[which].start, end: t, score }
        waited = 0
        return null
      }
      if (!pending || ++waited < SETTLE) return null
      const hit = pending
      pending = null
      // Mostly silence or noise is not a call, however the numbers fell.
      if (speechShare(hit.start, hit.end) < 0.45) return null
      quietUntil = t + 60 // a moment before it listens for her again
      return hit
    },
    /** The closest anything has come so far, as a share of the threshold (below 1 wakes her). */
    get closest() {
      return closest
    },
  }
}

/** How close any part of a recording comes to her samples, as a share of the threshold. For tests and tuning. */
export function closeness(model: WakeModel, frames: Frame[]): number {
  const s = createSpotter(model, -1)
  frames.forEach((f) => s.push(f))
  return s.closest
}

/** Whether one recorded sample can be used: enough was said, and not a whole sentence. */
export function checkSample(frames: Frame[]): 'ok' | 'short' | 'long' {
  const t = trimFrames(frames)
  return !t ? 'short' : t.length > MAX_FRAMES ? 'long' : 'ok'
}

export type EnrolResult = { ok: true; model: WakeModel } | { ok: false; reason: 'short' | 'long' | 'different'; which?: number }

/** The spoken part of a sample, with 10 ms of air on each side; null if too little was said. (Any more quiet in her
    samples and the match leaks into the silence before she speaks.) */
export function trimFrames(frames: Frame[]): Frame[] | null {
  const loud = frames.map((f) => f.energy)
  const gate = Math.max(0.003, Math.max(0, ...loud) * 0.08)
  const first = loud.findIndex((e) => e > gate)
  if (first < 0) return null
  let last = first
  for (let i = loud.length - 1; i > first; i--)
    if (loud[i] > gate) {
      last = i
      break
    }
  const out = frames.slice(Math.max(0, first - 1), Math.min(frames.length, last + 2))
  return out.length >= MIN_FRAMES ? out : null
}

/** Builds her wake model from three samples of "Hi Aashna" (each with a little quiet around it), or says what was
    wrong with them. */
export function enrol(samples: Frame[][]): EnrolResult {
  const trimmed: Frame[][] = []
  for (const [i, s] of samples.entries()) {
    const t = trimFrames(s)
    if (!t) return { ok: false, reason: 'short', which: i }
    if (t.length > MAX_FRAMES) return { ok: false, reason: 'long', which: i }
    trimmed.push(t)
  }
  const levels = trimmed.map((s) => s.reduce((sum, f) => sum + levelOf(f.mel), 0) / s.length)
  const floor = samples.map(noiseOf).reduce((a, b) => higher(a, b))
  const relative = levels.map((l) => shift(floor, -l)).reduce((a, b) => higher(a, b))
  const prints = trimmed.map((s, i) => fingerprints(s.map((f) => f.mel), levels[i], relative))
  const n = prints.length
  const d = prints.map(() => new Array<number>(n).fill(0))
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      const track = createTrack(prints[i])
      let best = Infinity
      prints[j].forEach((v, t) => (best = Math.min(best, track.push(v, t).score)))
      d[i][j] = best
    }
  const pair = d.flatMap((row, i) => row.filter((_, j) => j !== i))
  // One sample unlike the others (a cough, another phrase): ask for that one again. It is the one furthest from the
  // rest, and it is odd when it is much further from them than they are from each other.
  const apart = d.map((row, i) => row.reduce((sum, x, j) => (j === i ? sum : sum + x + d[j][i]), 0) / (2 * (n - 1)))
  const odd = apart.indexOf(Math.max(...apart))
  const others = pair.length > 2 ? d.flatMap((row, i) => (i === odd ? [] : row.filter((_, j) => j !== i && j !== odd))) : pair
  const usual = Math.max(0.5, others.reduce((a, b) => a + b, 0) / others.length)
  if (!Number.isFinite(apart[odd]) || apart[odd] > usual * 1.7) return { ok: false, reason: 'different', which: odd }
  const round = (x: number) => Math.round(x * 100) / 100
  return {
    ok: true,
    model: {
      templates: trimmed.map((s) => s.map((f) => Array.from(f.mel, round))),
      levels: levels.map(round),
      floor: Array.from(floor, round),
      threshold: Math.max(MIN_THRESHOLD, Math.max(...pair) * MARGIN),
    },
  }
}
