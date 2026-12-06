import { useEffect, useState } from 'react'

/** The current time, refreshed every `everyMs` (aligned to the next tick so clocks change on the minute). */
export function useNow(everyMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let interval = 0
    const timeout = window.setTimeout(() => {
      setNow(new Date())
      interval = window.setInterval(() => setNow(new Date()), everyMs)
    }, everyMs - (Date.now() % everyMs))
    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  }, [everyMs])
  return now
}

/** Seconds left until `startedAt + seconds`; calls onDone once when it reaches zero. */
export function useCountdown(startedAt: number, seconds: number, onDone: () => void): number {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil(seconds - (Date.now() - startedAt) / 1000)))
  useEffect(() => {
    let fired = false
    const tick = () => {
      const l = Math.max(0, Math.ceil(seconds - (Date.now() - startedAt) / 1000))
      setLeft(l)
      if (l === 0 && !fired) {
        fired = true
        onDone()
      }
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => clearInterval(id)
    // onDone is intentionally read once per countdown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, seconds])
  return left
}

/** Matches a CSS media query, live. */
export function useMedia(query: string): boolean {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

/** Whether the page is on screen (not in a background tab, not with the screen off). */
export function useVisible(): boolean {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  useEffect(() => {
    const on = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

/** Keeps the screen from going dark while `on`. The browser lets go when the page is hidden; it is asked again
    when the page comes back. */
export function useScreenAwake(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let gone = false
    const ask = () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      navigator.wakeLock.request('screen').then(
        (l) => (gone ? void l.release() : (lock = l)),
        () => {}, // not allowed (battery saver, no permission): the screen sleeps as usual
      )
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [on])
}
