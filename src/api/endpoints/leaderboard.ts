import { supabase } from '../supabase'
import type { Leaderboard } from '../types'

export const LEADERBOARD_SIZE = 5

export async function getLeaderboard(
  limit = LEADERBOARD_SIZE,
  playerId?: string,
): Promise<Leaderboard> {
  const { data: allScores } = await supabase
    .from('scores')
    .select('*')
    .order('score', { ascending: false })
    .order('best_streak', { ascending: false })
    .order('created_at', { ascending: true })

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
