import { request } from '../client'
import { USE_MOCK } from '../config'
import { mockGetLeaderboard } from '../mock/handlers'
import type { Leaderboard } from '../types'

export const LEADERBOARD_SIZE = 5

export function getLeaderboard(
  limit = LEADERBOARD_SIZE,
  playerId?: string,
): Promise<Leaderboard> {
  if (USE_MOCK) return mockGetLeaderboard(limit, playerId)

  const query = new URLSearchParams({ limit: String(limit) })
  if (playerId) query.set('playerId', playerId)
  return request<Leaderboard>(`/api/leaderboard?${query}`)
}
