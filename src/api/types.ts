/** Wire contracts shared by the mock layer and the eventual live backend. */

export interface PlayerSession {
  token: string
  playerId: string
  displayName: string
}

export type SessionStatusState = 'validating' | 'accepted' | 'rejected'

export interface SessionStatus {
  state: SessionStatusState
  reason?: string
}

export interface CreateSessionRequest {
  name: string
  code: string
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

export class ApiError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}
