import { supabase } from '../supabase'
import {
  EVENT_SESSION_IDS,
  type EventSession,
  type EventSessionId,
  type EventSessionStatus,
} from '../types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isEventSessionId(value: unknown): value is EventSessionId {
  return EVENT_SESSION_IDS.some((id) => id === value)
}

export function parseEventSessionId(value: unknown): EventSessionId | null {
  return isEventSessionId(value) ? value : null
}

/** Display name for a board, matching the labels seeded in supabase/rls.sql. */
export function boardLabel(sessionId: EventSessionId | null): string {
  return sessionId === null ? 'Leaderboard' : `${sessionId} Session`
}

function parseSession(raw: unknown): EventSession | null {
  if (!isRecord(raw) || !isEventSessionId(raw.id)) return null
  if (raw.state !== 'inactive' && raw.state !== 'ready') return null
  if (typeof raw.label !== 'string' || typeof raw.in_round !== 'boolean') return null
  if (typeof raw.joined !== 'number') return null
  if (raw.round_starts_at !== null && typeof raw.round_starts_at !== 'number') return null

  return {
    id: raw.id,
    label: raw.label,
    state: raw.state,
    roundStartsAt: raw.round_starts_at,
    inRound: raw.in_round,
    joined: raw.joined,
  }
}

/** Reads every session's state and measures this device's clock against the server's. */
export async function fetchEventSessionStatus(): Promise<EventSessionStatus> {
  const sentAt = Date.now()
  const { data, error } = await supabase.rpc('event_session_status')
  const receivedAt = Date.now()
  if (error) throw new Error('Could not reach the session server. Check the connection.')

  if (!isRecord(data) || typeof data.server_now !== 'number' || !Array.isArray(data.sessions)) {
    throw new Error('The session server sent an unexpected reply.')
  }

  const sessions: EventSession[] = []
  for (const raw of data.sessions) {
    const session = parseSession(raw)
    if (!session) throw new Error('The session server sent an unexpected reply.')
    sessions.push(session)
  }
  sessions.sort((a, b) => EVENT_SESSION_IDS.indexOf(a.id) - EVENT_SESSION_IDS.indexOf(b.id))

  return {
    sessions,
    // The server read its clock roughly halfway through the round trip.
    clockOffsetMs: (sentAt + receivedAt) / 2 - data.server_now,
    roundTripMs: receivedAt - sentAt,
  }
}

/** The session players are currently joining, if any; the database allows at most one. */
export function readySession(sessions: EventSession[]): EventSession | null {
  return sessions.find((session) => session.state === 'ready') ?? null
}
