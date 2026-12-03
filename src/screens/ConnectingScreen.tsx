import { useEffect, useState } from 'react'
import { createSession } from '../api/endpoints/session'
import { useSession } from '../app/useSession'
import { Screen } from '../components/layout/Screen'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { ApiError } from '../api/types'
import { messageFor } from '../utils/errors'

export function ConnectingScreen() {
  const { state, dispatch } = useSession()
  const [failure, setFailure] = useState<string | null>(null)
  // A wrong name or PIN fails the same way again, so only going back helps.
  const [canRetry, setCanRetry] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const { credentials } = state

  useEffect(() => {
    if (!credentials) {
      dispatch({ type: 'auth/rejected', reason: 'Sign in to continue.' })
      return
    }

    const controller = new AbortController()
    createSession(credentials, controller.signal)
      .then((player) => dispatch({ type: 'auth/granted', player }))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return
        setFailure(messageFor(error))
        setCanRetry(!(error instanceof ApiError && error.code === 'invalid_entry'))
      })

    return () => {
      controller.abort()
    }
  }, [credentials, dispatch, attempt])

  if (failure) {
    return (
      <Screen scrim className="items-center justify-center text-center">
        <p className="font-display text-[12px] tracking-widest text-blood-500">
          Turned Away
        </p>
        <p className="max-w-[28ch] text-sm text-mist">{failure}</p>
        <div className="flex w-full flex-col gap-3 pt-4">
          {canRetry && (
            <Button
              onClick={() => {
                setFailure(null)
                setAttempt((n) => n + 1)
              }}
            >
              Try Again
            </Button>
          )}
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
      <Spinner label="Awaiting admission" />
      <p className="max-w-[26ch] text-sm text-mist">
        Please wait in the queue for an admin to admit you.
      </p>
    </Screen>
  )
}
