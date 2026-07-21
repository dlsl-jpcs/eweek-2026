import { ApiError } from '../types'
import type {
  CreateSessionRequest,
  Leaderboard,
  PlayerSession,
  SubmitScoreRequest,
  SubmitScoreResult,
} from '../types'
import {
  MOCK_CODES,
  addScore,
  getUsedCodes,
  markCodeUsed,
  rankedScores,
} from './db'
import { simulate } from './simulate'

/** Loose upper bound standing in for the sanity check the real API will run. */
const MAX_PLAUSIBLE_SCORE = 200_000

/** Mock tokens carry the code and player name so no server session store is needed. */
function encodeToken(code: string, name: string): string {
  return `mock.${code}.${btoa(encodeURIComponent(name))}`
}

function decodeToken(token: string): { code: string; name: string } | null {
  const [prefix, code, encodedName] = token.split('.')
  if (prefix !== 'mock' || !code || !encodedName) return null
  try {
    return { code, name: decodeURIComponent(atob(encodedName)) }
  } catch {
    return null
  }
}

export async function mockCreateSession(
  req: CreateSessionRequest,
): Promise<PlayerSession> {
  await simulate('session')

  const name = req.name.trim()
  if (name.length < 2 || name.length > 16) {
    throw new ApiError('invalid_name', 'Name must be 2–16 characters.')
  }

  const code = req.code.trim().toUpperCase()
  if (!MOCK_CODES.includes(code)) {
    throw new ApiError('invalid_code', 'That access code is not on the list.')
  }
  if (getUsedCodes().includes(code)) {
    throw new ApiError('code_used', 'That access code has already been played.')
  }

  markCodeUsed(code)

  return {
    token: encodeToken(code, name),
    playerId: `player-${code}`,
    displayName: name,
  }
}

/** Dev-only session that skips validation and does not consume a code. */
export function mockDevSession(name = 'Dev Hunter'): PlayerSession {
  return {
    token: encodeToken('DEVMODE', name),
    playerId: 'player-DEVMODE',
    displayName: name,
  }
}

export async function mockSubmitScore(
  req: SubmitScoreRequest,
): Promise<SubmitScoreResult> {
  await simulate('score')

  const claims = decodeToken(req.token)
  if (!claims) {
    throw new ApiError('unauthorized', 'Session expired. Sign in again.')
  }
  if (req.score < 0 || req.score > MAX_PLAUSIBLE_SCORE) {
    return { accepted: false, rank: null, reason: 'Score failed validation.' }
  }

  const playerId = `player-${claims.code}`
  addScore({
    playerId,
    displayName: claims.name,
    score: req.score,
    bestStreak: req.bestStreak,
    rank: 0,
    createdAt: Date.now(),
    runId: req.runId,
  })

  const rank = rankedScores().findIndex((entry) => entry.playerId === playerId) + 1
  return { accepted: true, rank: rank || null }
}

export async function mockGetLeaderboard(
  limit: number,
  playerId?: string,
): Promise<Leaderboard> {
  await simulate('leaderboard')

  const ranked = rankedScores()
  const mine = playerId
    ? ranked.find((entry) => entry.playerId === playerId)
    : undefined

  return {
    entries: ranked.slice(0, limit),
    me: mine && mine.rank > limit ? mine : null,
  }
}
