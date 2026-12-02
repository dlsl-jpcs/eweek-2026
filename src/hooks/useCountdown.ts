import { useEffect, useState } from 'react'

/** Counts down whole numbers to zero, then fires `onDone` once. */
export function useCountdown(from: number, onDone: () => void) {
  const [value, setValue] = useState(from)

  useEffect(() => {
    if (value <= 0) {
      const id = setTimeout(onDone, 400)
      return () => clearTimeout(id)
    }

    const id = setTimeout(() => setValue((n) => n - 1), 800)
    return () => clearTimeout(id)
  }, [value, onDone])

  return value
}

const TICK_MS = 50

function secondsUntil(targetMs: number): number {
  return Math.max(0, Math.ceil((targetMs - Date.now()) / 1000))
}

/**
 * Counts down whole seconds to an absolute local-clock time and fires `onDone` when it arrives.
 * Re-reads the clock every tick, so phones that mounted at different moments still finish
 * together.
 */
export function useCountdownTo(targetMs: number, onDone: () => void) {
  const [value, setValue] = useState(() => secondsUntil(targetMs))

  useEffect(() => {
    const id = setInterval(() => {
      setValue(secondsUntil(targetMs))
      if (Date.now() >= targetMs) {
        clearInterval(id)
        onDone()
      }
    }, TICK_MS)
    return () => clearInterval(id)
  }, [targetMs, onDone])

  return value
}
