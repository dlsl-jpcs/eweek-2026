import { supabase } from '../supabase'
import { EVENT_SESSION_IDS, type EventSessionId } from '../types'

/**
 * Admin writes go through PIN-checked database functions (supabase/rls.sql);
 * row-level security blocks the anon key from changing rows directly.
 */

/** Raised by the database functions when the PIN does not match. */
const INVALID_PIN_CODE = '28P01'
/** Raised when an argument is out of bounds; the message is written for the admin. */
const INVALID_VALUE_CODE = '22023'

function failureMessage(error: { code?: string; message: string }): string {
  if (error.code === INVALID_PIN_CODE) {
    return 'The admin PIN was not accepted. Log out and sign in again.'
  }
  if (error.code === INVALID_VALUE_CODE) return error.message
  return 'The change did not save. Check the connection and try again.'
}

export async function checkAdminPin(pin: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_check_pin', { p_pin: pin })
  if (error) throw new Error('Could not check the PIN. Check the connection and try again.')
  return data === true
}

export async function setQueueStatus(
  pin: string,
  queueId: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_queue_status', {
    p_pin: pin,
    p_id: queueId,
    p_status: status,
  })
  if (error) throw new Error(failureMessage(error))
}

/** Deletes one run by `run_id`, or every run of a player by `player_id`. */
export async function deleteScore(pin: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_score', { p_pin: pin, p_id: id })
  if (error) throw new Error(failureMessage(error))
}

export interface ManualScore {
  name: string
  score: number
  bestStreak: number
  /** null for the main board. */
  sessionId: EventSessionId | null
}

/** Adds a score by hand; the database applies the same bounds as a player submission. */
export async function addScore(pin: string, entry: ManualScore): Promise<void> {
  const { error } = await supabase.rpc('admin_add_score', {
    p_pin: pin,
    p_name: entry.name,
    p_score: entry.score,
    p_best_streak: entry.bestStreak,
    p_session_id: entry.sessionId,
  })
  if (error) throw new Error(failureMessage(error))
}

/** Ready sends every new player to this session's waiting area; only one can be ready. */
export async function setEventSessionState(
  pin: string,
  sessionId: EventSessionId,
  state: 'inactive' | 'ready',
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_event_session_state', {
    p_pin: pin,
    p_id: sessionId,
    p_state: state,
  })
  if (error) throw new Error(failureMessage(error))
}

/** Schedules a round a few seconds ahead; every waiting player starts it at the same moment. */
export async function setEventSessionPin(
  pin: string,
  sessionId: EventSessionId,
  sessionPin: string,
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_event_session_code', {
    p_pin: pin,
    p_id: sessionId,
    p_code: sessionPin,
  })
  if (error) throw new Error(failureMessage(error))
}

export type EventSessionPins = Record<EventSessionId, string | null>

/** Each session's join PIN, or null where none is set yet. */
export async function getEventSessionPins(pin: string): Promise<EventSessionPins> {
  const { data, error } = await supabase.rpc('admin_event_session_codes', { p_pin: pin })
  if (error) throw new Error(failureMessage(error))

  const pins: EventSessionPins = { IT: null, CS: null }
  if (typeof data !== 'object' || data === null) return pins
  for (const id of EVENT_SESSION_IDS) {
    const value: unknown = Reflect.get(data, id)
    pins[id] = typeof value === 'string' ? value : null
  }
  return pins
}

export async function startEventSession(pin: string, sessionId: EventSessionId): Promise<void> {
  const { error } = await supabase.rpc('admin_start_event_session', {
    p_pin: pin,
    p_id: sessionId,
  })
  if (error) throw new Error(failureMessage(error))
}
