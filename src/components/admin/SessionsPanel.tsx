import { useEffect, useState, type FormEvent } from 'react'
import {
  getEventSessionPins,
  setEventSessionPin,
  setEventSessionState,
  startEventSession,
  type EventSessionPins,
} from '../../api/endpoints/admin'
import { fetchEventSessionStatus } from '../../api/endpoints/eventSessions'
import type { EventSession } from '../../api/types'
import { GAME_CONFIG } from '../../game/config'
import { Button } from '../ui/Button'
import { Pill } from '../ui/Pill'
import { TextField } from '../ui/TextField'

interface SessionsPanelProps {
  /** Null when the dashboard was opened without the PIN, which makes the panel read only. */
  adminPin: string | null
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

export function SessionsPanel({ adminPin, locked, pendingId, onAction }: SessionsPanelProps) {
  const [data, setData] = useState<PanelData | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [pins, setPins] = useState<EventSessionPins | null>(null)
  const [pinsFailure, setPinsFailure] = useState<string | null>(null)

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

  useEffect(() => {
    if (!adminPin) return
    let cancelled = false
    getEventSessionPins(adminPin)
      .then((next) => {
        if (!cancelled) setPins(next)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setPinsFailure(error instanceof Error ? error.message : 'Could not load the join PINs.')
      })
    return () => {
      cancelled = true
    }
  }, [adminPin])

  if (!data) {
    return (
      <p className="mt-8 text-center font-display text-[10px] tracking-widest text-mist uppercase">
        {failure ?? 'Loading sessions…'}
      </p>
    )
  }

  const savePin = (session: EventSession, sessionPin: string) =>
    onAction(`${session.id}-pin`, async (pin) => {
      await setEventSessionPin(pin, session.id, sessionPin)
      setPins(await getEventSessionPins(pin))
    })

  return (
    <div className="flex flex-col gap-4">
      <p className="font-display text-[9px] leading-relaxed text-mist">
        While a session is ready, every player must enter a session&apos;s join PIN. They skip the
        queue and wait for you to start that session&apos;s round.
      </p>
      {(failure ?? pinsFailure) && (
        <p role="alert" className="font-display text-[9px] leading-relaxed text-blood-500">
          {failure ?? pinsFailure}
        </p>
      )}

      {data.sessions.map((session) => {
        const busy = pendingId === session.id
        const joinPin = pins?.[session.id] ?? null
        return (
          <section key={session.id} className="flex flex-col gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm text-parchment">{session.label}</h2>
              <Pill tone={session.state === 'ready' ? 'gold' : 'neutral'}>
                {roundStatus(session, data.serverNow)}
              </Pill>
            </div>

            <p className="font-display text-[9px] text-mist">
              Join PIN:{' '}
              <span className="text-parchment">
                {adminPin ? (joinPin ?? 'not set') : 'hidden without the admin PIN'}
              </span>
            </p>
            {adminPin && (
              <JoinPinForm
                key={joinPin ?? 'unset'}
                current={joinPin}
                saving={pendingId === `${session.id}-pin`}
                disabled={locked}
                onSave={(sessionPin) => savePin(session, sessionPin)}
              />
            )}

            {session.state === 'ready' && (
              <p className="font-display text-[9px] text-bronze-300">
                {session.joined} player{session.joined === 1 ? '' : 's'} waiting
              </p>
            )}

            {session.state === 'inactive' ? (
              <Button
                variant="secondary"
                loading={busy}
                disabled={locked || joinPin === null}
                onClick={() =>
                  onAction(session.id, (pin) => setEventSessionState(pin, session.id, 'ready'))
                }
              >
                {adminPin && joinPin === null ? 'Set a join PIN first' : 'Set ready'}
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

interface JoinPinFormProps {
  current: string | null
  saving: boolean
  disabled: boolean
  onSave: (sessionPin: string) => void
}

function JoinPinForm({ current, saving, disabled, onSave }: JoinPinFormProps) {
  const [value, setValue] = useState(current ?? '')
  const normalized = value.trim().toUpperCase()
  const valid = /^[A-Z0-9]{4,12}$/.test(normalized)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (valid && normalized !== current) onSave(normalized)
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <div className="flex-1">
        <TextField
          label={current ? 'Change join PIN' : 'New join PIN'}
          value={value}
          maxLength={12}
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="4-12 letters or digits"
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <Button
        type="submit"
        variant="secondary"
        fullWidth={false}
        loading={saving}
        disabled={disabled || !valid || normalized === current}
      >
        Save
      </Button>
    </form>
  )
}
