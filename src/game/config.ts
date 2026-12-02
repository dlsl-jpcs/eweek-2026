/** Every tunable number for a round lives here. */

export const GAME_CONFIG = {
  /** Round length, per REQ-2.1. */
  durationMs: 60_000,

  /** Points for a hostile hit, before the combo multiplier. */
  hostileBasePoints: 100,
  /** Flat deduction for shooting a friendly. */
  friendlyPenalty: 250,
  /**
   * Reward when a friendly retreats untouched, multiplied by the combo like a hit, so restraint
   * scores too and a round with few beasts is not simply unlucky. Does not raise or break the
   * combo. Keep it a multiple of 50: supabase/rls.sql rejects scores that are not.
   */
  friendlySparePoints: 50,
  /** Combo caps out so late-round scores stay in a sane range. */
  maxCombo: 20,

  /** Spawn cadence eases from the first value to the second across the round. */
  spawnIntervalMs: { start: 950, end: 380 },
  /** How long a target stays out before retreating. */
  targetLifetimeMs: { start: 1900, end: 850 },
  /** Share of spawns that are friendly; rises so the round stays risky. */
  friendlyRatio: { start: 0.25, end: 0.4 },
  /** Concurrent targets allowed on screen. */
  maxActiveTargets: { start: 2, end: 4 },

  /** Pop-in and retreat animation windows, carved out of the lifetime. */
  emergeMs: 180,
  retreatMs: 180,

  /** Virtual play area. 1:2 so it cover-fits exactly like the painted scene. */
  virtualWidth: 1080,
  virtualHeight: 2160,
  /** Tap forgiveness radius in virtual units, added to the target radius. */
  tapSlop: 24,
  /** Target hit radius in virtual units. */
  targetRadius: 96,

  /** Arrow flight time for the shot VFX. */
  arrowFlightMs: 120,
} as const

/** Linear ramp from `start` to `end` over round progress (0 → 1). */
export function ramp(range: { start: number; end: number }, progress: number) {
  const t = Math.min(1, Math.max(0, progress))
  return range.start + (range.end - range.start) * t
}
