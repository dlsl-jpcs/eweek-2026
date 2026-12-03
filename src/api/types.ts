/** Wire contracts shared by the mock layer and the eventual live backend. */

/** The event sessions in supabase/rls.sql; a null session means the main board. */
export const EVENT_SESSION_IDS = ['IT', 'CS'] as const
export type EventSessionId = (typeof EVENT_SESSION_IDS)[number]

export interface PlayerSession {
  token: string
  playerId: string
  displayName: string
  /** Set when the player joined while an event session was ready; they play in its rounds. */
  sessionId: EventSessionId | null
}

export interface EventSession {
  id: EventSessionId
  label: string
  state: 'inactive' | 'ready'
  /** Server epoch ms when the latest round starts (or started); null before the first round. */
  roundStartsAt: number | null
  inRound: boolean
  /** Players who joined since the session was set ready or since the last round was started. */
  joined: number
}

export interface EventSessionStatus {
  sessions: EventSession[]
  /** Local clock minus server clock, in ms, measured on this request. */
  clockOffsetMs: number
  /** Round trip of the request; smaller trips give a more accurate offset. */
  roundTripMs: number
}

export interface CreateSessionRequest {
  name: string
  /** Join PIN for an event session; empty means the normal admission queue. */
  sessionPin: string
}

/** Final tally for one 60-second round. */
export interface RunSummary {
  /** Idempotency key — the backend must reject a second write for the same run. */
  runId: string
  score: number
  bestStreak: number
  kills: number
  misses: number
  friendlyHits: number
  durationMs: number
}

export interface SubmitScoreRequest extends RunSummary {
  token: string
}

export interface SubmitScoreResult {
  accepted: boolean
  rank: number | null
  reason?: string
}

export interface LeaderboardEntry {
  playerId: string
  displayName: string
  score: number
  bestStreak: number
  rank: number
}

export interface Leaderboard {
  entries: LeaderboardEntry[]
  /** The current player's standing, present when they fall outside the visible top N. */
  me: LeaderboardEntry | null
}

export type ApiErrorCode =
  | 'invalid_code'
  | 'code_used'
  | 'invalid_name'
  | 'unauthorized'
  | 'rejected_score'
  | 'network'
  | 'timeout'
  | 'server'
  /** The server refused what the player typed (name or session PIN); retrying cannot help. */
  | 'invalid_entry'

export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}
