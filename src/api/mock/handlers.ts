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
  addToQueue,
  getQueue,
  removeFromQueue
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
  const name = req.name.trim()
  if (name.length < 2 || name.length > 16) {
    throw new ApiError('invalid_name', 'Name must be 2–16 characters.')
  }

  const id = `player-${Date.now()}-${Math.floor(Math.random() * 1000)}`
  addToQueue(id, name)

  // Poll until approved or rejected (max ~5 mins)
  let attempts = 0
  while (attempts < 300) {
    attempts++
    await new Promise(r => setTimeout(r, 1000))
    const queue = getQueue()
    const entry = queue.find(q => q.id === id)
    
    if (!entry) {
      throw new ApiError('unauthorized', 'You were removed from the queue.')
    }
    
    if (entry.status === 'approved') {
      removeFromQueue(id)
      return {
        token: encodeToken(id, name),
        playerId: id,
        displayName: name,
      }
    }
    
    if (entry.status === 'rejected') {
      removeFromQueue(id)
      throw new ApiError('unauthorized', 'The admin rejected your entry.')
    }
  }

  throw new ApiError('timeout', 'Queue wait timed out.')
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
