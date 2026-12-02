import { useEffect, useState } from 'react'
import { setEventSessionState, startEventSession } from '../../api/endpoints/admin'
import { fetchEventSessionStatus, readySession } from '../../api/endpoints/eventSessions'
import type { EventSession } from '../../api/types'
import { GAME_CONFIG } from '../../game/config'
import { Button } from '../ui/Button'
import { Pill } from '../ui/Pill'

interface SessionsPanelProps {
  /** Whether admin actions are currently blocked (no PIN, or another action is saving). */
  locked: boolean
  pendingId: string | null
  onAction: (id: string, action: (pin: string) => Promise<void>) => void
}

interface PanelData {
  sessions: EventSession[]
  /** Server-corrected "now" at the time of the last poll, in server epoch ms. */
  serverNow: number
}

function roundStatus(session: EventSession, serverNow: number): string {
  if (session.state === 'inactive') return 'Inactive'
  if (!session.inRound || session.roundStartsAt === null) return 'Ready'
  const untilStart = session.roundStartsAt - serverNow
  if (untilStart > 0) return `Starting in ${Math.ceil(untilStart / 1000)}s`
  const left = session.roundStartsAt + GAME_CONFIG.durationMs - serverNow
  return left > 0 ? `In round, ${Math.ceil(left / 1000)}s left` : 'Round ending'
}

export function SessionsPanel({ locked, pendingId, onAction }: SessionsPanelProps) {
  const [data, setData] = useState<PanelData | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = () => {
      fetchEventSessionStatus()
        .then((status) => {
          if (cancelled) return
          setData({ sessions: status.sessions, serverNow: Date.now() - status.clockOffsetMs })
          setFailure(null)
        })
        .catch((error: unknown) => {
          if (cancelled) return
          setFailure(error instanceof Error ? error.message : 'Could not load the sessions.')
        })
    }

    load()
    const interval = setInterval(load, 1000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  if (!data) {
    return (
      <p className="mt-8 text-center font-display text-[10px] tracking-widest text-mist uppercase">
        {failure ?? 'Loading sessions…'}
      </p>
    )
  }

  const ready = readySession(data.sessions)

  return (
    <div className="flex flex-col gap-4">
      <p className="font-display text-[9px] leading-relaxed text-mist">
        While a session is ready, new players skip the queue and wait for you to start the round.
        Only one session can be ready at a time.
      </p>
      {failure && (
        <p role="alert" className="font-display text-[9px] leading-relaxed text-blood-500">
          {failure}
        </p>
      )}

      {data.sessions.map((session) => {
        const busy = pendingId === session.id
        const otherReady = ready !== null && ready.id !== session.id
        return (
          <section key={session.id} className="flex flex-col gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm text-parchment">{session.label}</h2>
              <Pill tone={session.state === 'ready' ? 'gold' : 'neutral'}>
                {roundStatus(session, data.serverNow)}
              </Pill>
            </div>

            {session.state === 'ready' && (
              <p className="font-display text-[9px] text-bronze-300">
                {session.joined} player{session.joined === 1 ? '' : 's'} waiting
              </p>
            )}

            {session.state === 'inactive' ? (
              <Button
                variant="secondary"
                loading={busy}
                disabled={locked || otherReady}
                onClick={() =>
                  onAction(session.id, (pin) => setEventSessionState(pin, session.id, 'ready'))
                }
              >
                {otherReady ? `${ready.label} is ready` : 'Set ready'}
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={locked}
                  onClick={() =>
                    onAction(session.id, (pin) => setEventSessionState(pin, session.id, 'inactive'))
                  }
                >
                  Set inactive
                </Button>
                <Button
                  loading={busy}
                  disabled={locked || session.inRound}
                  onClick={() => onAction(session.id, (pin) => startEventSession(pin, session.id))}
                >
                  Start round
                </Button>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
