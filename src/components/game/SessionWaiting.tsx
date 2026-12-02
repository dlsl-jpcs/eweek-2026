import { useEffect, useState } from 'react'
import { fetchEventSessionStatus } from '../../api/endpoints/eventSessions'
import type { EventSession, EventSessionId } from '../../api/types'
import { decideRound } from '../../app/eventRound'
import { useSession } from '../../app/useSession'
import { useWakeLock } from '../../hooks/useWakeLock'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Spinner } from '../ui/Spinner'

const POLL_INTERVAL_MS = 1000

/**
 * Waiting area for an event session. Polls the session and, when the admin starts a round,
 * hands every waiting phone the same server-corrected start time.
 */
export function SessionWaiting({ sessionId }: { sessionId: EventSessionId }) {
  const { dispatch } = useSession()
  const [session, setSession] = useState<EventSession | null>(null)
  const [closed, setClosed] = useState(false)
  const [connectionLost, setConnectionLost] = useState(false)
  useWakeLock()

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    // The sample with the shortest round trip gives the most accurate clock offset.
    let bestSample: { clockOffsetMs: number; roundTripMs: number } | null = null
    let skippedRoundStartsAt: number | null = null

    const poll = () => {
      fetchEventSessionStatus()
        .then((status) => {
          if (cancelled) return
          if (!bestSample || status.roundTripMs < bestSample.roundTripMs) {
            bestSample = { clockOffsetMs: status.clockOffsetMs, roundTripMs: status.roundTripMs }
          }
          const offset = bestSample.clockOffsetMs
          const mine = status.sessions.find((candidate) => candidate.id === sessionId)
          setConnectionLost(false)
          setSession(mine ?? null)

          const decision = decideRound(mine, Date.now() - offset, skippedRoundStartsAt)
          if (decision.kind === 'join') {
            dispatch({ type: 'round/scheduled', startsAt: decision.startsAt + offset })
            return
          }
          if (decision.kind === 'closed') {
            setClosed(true)
            return
          }
          if (decision.kind === 'skip') skippedRoundStartsAt = decision.startsAt
          timer = setTimeout(poll, POLL_INTERVAL_MS)
        })
        .catch((error: unknown) => {
          if (cancelled) return
          console.error('Session status check failed', error)
          setConnectionLost(true)
          timer = setTimeout(poll, POLL_INTERVAL_MS)
        })
    }

    poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [sessionId, dispatch])

  const label = session?.label ?? `${sessionId} Session`

  if (closed) {
    return (
      <Card tone="hostile" className="flex flex-col gap-4 text-center">
        <p className="font-display text-[10px] leading-relaxed tracking-widest text-parchment uppercase">
          The organizers closed the {label}.
        </p>
        <Button variant="secondary" onClick={() => dispatch({ type: 'session/reset' })}>
          Back to sign in
        </Button>
      </Card>
    )
  }

  return (
    <Card className="flex flex-col items-center gap-3 border-bronze-700 text-center">
      <p className="font-display text-[11px] tracking-widest text-bronze-300 uppercase">{label}</p>
      <Spinner label="Waiting for the hunt to begin" />
      <p className="font-display text-[9px] leading-relaxed text-mist">
        {session && session.joined > 0
          ? `${session.joined} hunter${session.joined === 1 ? '' : 's'} gathered. `
          : ''}
        Keep this screen open. Everyone starts together when the organizers begin the round.
      </p>
      {session?.inRound && (
        <p className="font-display text-[9px] leading-relaxed text-parchment">
          A round is underway. You will join the next one.
        </p>
      )}
      {connectionLost && (
        <p role="alert" className="font-display text-[9px] leading-relaxed text-blood-500">
          Connection lost. Reconnecting…
        </p>
      )}
    </Card>
  )
}
