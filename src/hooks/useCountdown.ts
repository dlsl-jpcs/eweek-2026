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
