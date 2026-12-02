import { useEffect } from 'react'

/**
 * Keeps the screen on while mounted, where the browser supports it. Without it, a phone left in
 * a waiting area can lock and miss the moment a round starts.
 */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return

    let sentinel: WakeLockSentinel | null = null
    let unmounted = false

    const request = () => {
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (unmounted) void lock.release()
          else sentinel = lock
        })
        .catch((error: unknown) => {
          // Denied (e.g. battery saver) is fine: the waiting area still works, it just may sleep.
          console.warn('Screen wake lock unavailable', error)
        })
    }

    // The browser drops the lock whenever the tab is hidden, so take it again on return.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') request()
    }

    request()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      unmounted = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void sentinel?.release()
    }
  }, [])
}
