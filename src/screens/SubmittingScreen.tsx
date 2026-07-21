import { useEffect, useRef, useState } from 'react'
import { submitScore } from '../api/endpoints/scores'
import { useSession } from '../app/useSession'
import { Screen } from '../components/layout/Screen'
import { Button } from '../components/ui/Button'
import { Spinner } from '../components/ui/Spinner'
import { formatScore } from '../utils/format'
import { messageFor } from '../utils/errors'

export function SubmittingScreen() {
  const { state, dispatch } = useSession()
  const [failure, setFailure] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const { run, player } = state
  // A score POST is not idempotent, so it must fire once per attempt even
  // though StrictMode mounts effects twice in development.
  const sentForAttempt = useRef(-1)

  useEffect(() => {
    if (!run) {
      dispatch({ type: 'submit/resolved', result: { accepted: false, rank: null } })
      return
    }
    if (sentForAttempt.current === attempt) return
    sentForAttempt.current = attempt

    // No cancellation flag: the request must resolve even across StrictMode's
    // double mount. Late dispatches are absorbed by the phase transition guard.
    submitScore({ ...run, token: player?.token ?? '' })
      .then((result) => dispatch({ type: 'submit/resolved', result }))
      .catch((error: unknown) => setFailure(messageFor(error)))
  }, [run, player, dispatch, attempt])

  return (
    <Screen scrim className="items-center justify-center text-center">
      <p className="font-display text-[10px] tracking-widest text-mist uppercase">
        Final tally
      </p>
      <p className="font-display text-3xl text-bronze-300 text-pixel-outline">
        {formatScore(run?.score ?? 0)}
      </p>

      {failure ? (
        <>
          <p className="max-w-[28ch] pt-4 text-sm text-blood-500">{failure}</p>
          <div className="flex w-full flex-col gap-3 pt-2">
            <Button
              onClick={() => {
                setFailure(null)
                setAttempt((n) => n + 1)
              }}
            >
              Send Again
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                dispatch({
                  type: 'submit/resolved',
                  result: { accepted: false, rank: null, reason: failure },
                })
              }
            >
              Skip
            </Button>
          </div>
        </>
      ) : (
        <div className="pt-6">
          <Spinner label="Carving your name" />
        </div>
      )}
    </Screen>
  )
}
