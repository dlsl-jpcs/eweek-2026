import { useEffect } from 'react'
import { Screen } from '../components/layout/Screen'
import { useSession } from '../app/useSession'
import { audioLoadPromise } from '../game/useGameLoop'

export function LoadingScreen() {
  const { dispatch } = useSession()

  useEffect(() => {
    let mounted = true
    audioLoadPromise.then(() => {
      if (mounted) dispatch({ type: 'loading/done' })
    })
    return () => { mounted = false }
  }, [dispatch])

  return (
    <Screen className="items-center justify-center bg-forest-900">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-bronze-300 border-t-transparent" />
        <p className="font-display text-[10px] uppercase tracking-widest text-mist">
          Loading Assets...
        </p>
      </div>
    </Screen>
  )
}
