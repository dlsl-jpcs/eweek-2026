import type { EventSession } from '../api/types'

/**
 * How late a waiting phone may first notice a round and still join it. Past this, the player
 * would start well behind everyone else, so they wait for the next round instead.
 */
export const LATE_JOIN_TOLERANCE_MS = 1000

export type RoundDecision =
  /** Start the countdown to this round (server epoch ms). */
  | { kind: 'join'; startsAt: number }
  /** Keep waiting for the admin to start a round. */
  | { kind: 'wait' }
  /** This round is already underway; never join it, wait for the next one. */
  | { kind: 'skip'; startsAt: number }
  /** The session was set inactive while the player waited. */
  | { kind: 'closed' }

/**
 * Decides what a player waiting in `session` should do right now.
 * `skippedRoundStartsAt` is a round this player already decided not to join.
 */
export function decideRound(
  session: EventSession | undefined,
  serverNowMs: number,
  skippedRoundStartsAt: number | null,
): RoundDecision {
  if (!session || session.state !== 'ready') return { kind: 'closed' }

  const startsAt = session.roundStartsAt
  if (startsAt === null || startsAt === skippedRoundStartsAt) return { kind: 'wait' }

  // A finished round's start time stays on the session until the next Start.
  if (!session.inRound) return { kind: 'wait' }

  return serverNowMs <= startsAt + LATE_JOIN_TOLERANCE_MS
    ? { kind: 'join', startsAt }
    : { kind: 'skip', startsAt }
}
