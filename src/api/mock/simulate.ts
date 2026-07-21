import { DEV_ENABLED, getDevSettings } from '../../components/dev/devStore'
import { ApiError, type ApiErrorCode } from '../types'

export type MockTarget = 'session' | 'score' | 'leaderboard'

/** Applies the dev panel's latency and failure settings to a mock call. */
export async function simulate(target: MockTarget): Promise<void> {
  if (!DEV_ENABLED) {
    await delay(250)
    return
  }

  const { apiLatencyMs, forceApiError, skipWaits } = getDevSettings()
  await delay(skipWaits ? 0 : apiLatencyMs)

  if (forceApiError === 'all' || forceApiError === target) {
    throw new ApiError(FAILURES[target], 'Simulated failure from the dev panel.')
  }
}

const FAILURES: Record<MockTarget, ApiErrorCode> = {
  session: 'server',
  score: 'rejected_score',
  leaderboard: 'network',
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
