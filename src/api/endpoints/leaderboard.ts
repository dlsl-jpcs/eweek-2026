import { supabase } from '../supabase'
import type { EventSessionId, Leaderboard } from '../types'

export const LEADERBOARD_SIZE = 5

/**
 * Every score on one board, best first. null is the main board; event session scores live only
 * on their own board.
 */
export function boardScoresQuery(sessionId: EventSessionId | null) {
  const query = supabase.from('scores').select('*')
  const onBoard = sessionId === null ? query.is('session_id', null) : query.eq('session_id', sessionId)
  return onBoard
    .order('score', { ascending: false })
    .order('best_streak', { ascending: false })
    .order('created_at', { ascending: true })
}

export async function getLeaderboard(
  limit = LEADERBOARD_SIZE,
  playerId?: string,
  sessionId: EventSessionId | null = null,
): Promise<Leaderboard> {
  const { data: allScores } = await boardScoresQuery(sessionId)

  if (!allScores) return { entries: [], me: null }

  const entries = allScores.map((s, i) => ({
    playerId: s.player_id,
    displayName: s.display_name,
    score: s.score,
    bestStreak: s.best_streak,
    rank: i + 1,
    createdAt: new Date(s.created_at).getTime(),
    runId: s.run_id
  }))

  const mine = playerId ? entries.find((entry) => entry.playerId === playerId) : undefined

  return {
    entries: entries.slice(0, limit),
    me: mine && mine.rank > limit ? mine : null,
  }
}
