import { useCallback } from 'react'
import { useSession } from '../app/useSession'
import { useDevSettings } from '../components/dev/useDevSettings'
import { Screen } from '../components/layout/Screen'
import { useCountdown, useCountdownTo } from '../hooks/useCountdown'

export function CountdownScreen() {
  const { state, dispatch } = useSession()
  const start = useCallback(() => dispatch({ type: 'countdown/done' }), [dispatch])

  return state.roundStartsAt === null ? (
    <SelfStartedCountdown onDone={start} />
  ) : (
    <SynchronizedCountdown startsAt={state.roundStartsAt} onDone={start} />
  )
}

function SelfStartedCountdown({ onDone }: { onDone: () => void }) {
  const { skipWaits } = useDevSettings()
  const value = useCountdown(skipWaits ? 0 : 3, onDone)
  return <CountdownView value={value} />
}

/** Event-session rounds: every waiting phone counts down to the same server-corrected moment. */
function SynchronizedCountdown({ startsAt, onDone }: { startsAt: number; onDone: () => void }) {
  const value = useCountdownTo(startsAt, onDone)
  return <CountdownView value={value} />
}

function CountdownView({ value }: { value: number }) {
  return (
    <Screen className="items-center justify-center bg-[radial-gradient(circle_at_50%_45%,var(--color-forest-700),var(--color-forest-900)_70%)]">
      <p className="font-display text-[10px] tracking-[0.4em] text-mist uppercase">
        Nock your arrow
      </p>
      <p
        key={value}
        className="animate-[ping_0.7s_ease-out_1] font-display text-6xl text-bronze-300 text-pixel-shadow"
      >
        {value > 0 ? value : '!'}
      </p>
    </Screen>
  )
}
