import { useEffect, useRef, useState } from 'react'
import { createSession } from '../api/endpoints/session'
import { useSession } from '../app/useSession'
import { Screen } from '../components/layout/Screen'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { messageFor } from '../utils/errors'

export function ConnectingScreen() {
  const { state, dispatch } = useSession()
  const [failure, setFailure] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const { credentials } = state
  // Claiming a code is not idempotent, so it must fire once per attempt even
  // though StrictMode mounts effects twice in development.
  const sentForAttempt = useRef(-1)

  useEffect(() => {
    if (!credentials) {
      dispatch({ type: 'auth/rejected', reason: 'Sign in to continue.' })
      return
    }
    if (sentForAttempt.current === attempt) return
    sentForAttempt.current = attempt

    createSession(credentials)
      .then((player) => dispatch({ type: 'auth/granted', player }))
      .catch((error: unknown) => setFailure(messageFor(error)))
  }, [credentials, dispatch, attempt])

  if (failure) {
    return (
      <Screen scrim className="items-center justify-center text-center">
        <p className="font-display text-[12px] tracking-widest text-blood-500">
          Turned Away
        </p>
        <p className="max-w-[28ch] text-sm text-mist">{failure}</p>
        <div className="flex w-full flex-col gap-3 pt-4">
          <Button
            onClick={() => {
              setFailure(null)
              setAttempt((n) => n + 1)
            }}
          >
            Try Again
          </Button>
          <Button
            variant="ghost"
            onClick={() => dispatch({ type: 'auth/rejected', reason: failure })}
          >
            Back to Sign In
          </Button>
        </div>
      </Screen>
    )
  }

  return (
    <Screen scrim className="items-center justify-center text-center">
      <Spinner label="Consulting the oracle" />
      <p className="max-w-[26ch] text-sm text-mist">
        Verifying your access code with the keepers of the grove.
      </p>
    </Screen>
  )
}
