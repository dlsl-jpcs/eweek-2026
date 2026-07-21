import { ANCHORS } from './anchors'
import { GAME_CONFIG, ramp } from './config'
import { FRIENDLIES, HOSTILES } from './creatures'
import type { Rng } from './rng'
import type { Anchor, Target } from './types'

/** Difficulty is a pure function of round progress (0 → 1). */
export function difficultyAt(progress: number) {
  return {
    spawnIntervalMs: ramp(GAME_CONFIG.spawnIntervalMs, progress),
    lifetimeMs: ramp(GAME_CONFIG.targetLifetimeMs, progress),
    friendlyRatio: ramp(GAME_CONFIG.friendlyRatio, progress),
    maxActive: Math.round(ramp(GAME_CONFIG.maxActiveTargets, progress)),
  }
}

/** Anchors not currently occupied, so two creatures never overlap. */
function freeAnchors(active: Target[]): Anchor[] {
  const taken = new Set(active.map((target) => target.anchorId))
  return ANCHORS.filter((anchor) => !taken.has(anchor.id))
}

export function createTarget(
  id: number,
  progress: number,
  elapsedMs: number,
  active: Target[],
  rng: Rng,
): Target | null {
  const open = freeAnchors(active)
  if (open.length === 0) return null

  const { friendlyRatio, lifetimeMs } = difficultyAt(progress)
  const friendly = rng.chance(friendlyRatio)
  const creature = rng.pick(friendly ? FRIENDLIES : HOSTILES)
  const anchor = rng.pick(open)

  return {
    id,
    creatureId: creature.id,
    allegiance: creature.allegiance,
    anchorId: anchor.id,
    x: anchor.x * GAME_CONFIG.virtualWidth,
    y: anchor.y * GAME_CONFIG.virtualHeight,
    cover: anchor.cover,
    spawnedAtMs: elapsedMs,
    // ±20% variance keeps the rhythm from feeling metronomic.
    lifetimeMs: lifetimeMs * (0.8 + rng.next() * 0.4),
    phase: 'emerging',
  }
}

/** Interval until the next spawn, jittered so waves do not sync up. */
export function nextSpawnDelay(progress: number, rng: Rng): number {
  const { spawnIntervalMs } = difficultyAt(progress)
  return spawnIntervalMs * (0.7 + rng.next() * 0.6)
}
