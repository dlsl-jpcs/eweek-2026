import { GAME_CONFIG } from './config'
import { createRng, type Rng } from './rng'
import {
  INITIAL_SCORE,
  applyEscape,
  applyFriendlyHit,
  applyHostileHit,
  applyMiss,
  applySpare,
  pointsFor,
  sparePointsFor,
} from './scoring'
import { createTarget, difficultyAt, nextSpawnDelay } from './spawner'
import type { EngineEvent, ScoreState, Shot, Snapshot, Target } from './types'

export interface EngineOptions {
  seed?: string
  durationMs?: number
}

/**
 * Headless round simulation. Owns no timers and touches no DOM — the caller
 * drives it with `update(dt)` and reads `snapshot()` for rendering.
 */
export class GameEngine {
  private readonly rng: Rng
  private readonly durationMs: number

  private elapsedMs = 0
  private nextSpawnAtMs = 0
  private nextTargetId = 1
  private targets: Target[] = []
  private shots: Shot[] = []
  private score: ScoreState = INITIAL_SCORE
  private events: EngineEvent[] = []
  private ended = false

  constructor({ seed = '', durationMs = GAME_CONFIG.durationMs }: EngineOptions = {}) {
    this.rng = createRng(seed)
    this.durationMs = durationMs
    this.nextSpawnAtMs = nextSpawnDelay(0, this.rng)
  }

  get progress(): number {
    return Math.min(1, this.elapsedMs / this.durationMs)
  }

  get running(): boolean {
    return !this.ended
  }

  /** Advances the round by `dtMs`. Safe to call after the round ends. */
  update(dtMs: number): void {
    if (this.ended) return

    this.elapsedMs = Math.min(this.durationMs, this.elapsedMs + dtMs)
    this.expireTargets()
    this.spawnDue()
    this.pruneShots()

    if (this.elapsedMs >= this.durationMs) {
      this.ended = true
      this.events.push({ type: 'end' })
    }
  }

  /** Resolves a tap at a virtual-space coordinate. */
  shoot(x: number, y: number): 'hit' | 'friendlyHit' | 'miss' | 'none' {
    if (this.ended) return 'none'

    const hit = this.targetAt(x, y)
    if (!hit) {
      this.breakCombo()
      this.score = applyMiss(this.score)
      this.events.push({ type: 'miss', x, y })
      this.shots.push({ x, y, firedAtMs: this.elapsedMs, outcome: 'miss' })
      return 'miss'
    }

    hit.phase = 'struck'
    hit.struckAtMs = this.elapsedMs

    if (hit.allegiance === 'hostile') {
      const points = pointsFor(this.score.combo)
      this.score = applyHostileHit(this.score)
      this.events.push({ type: 'hit', target: hit, points, combo: this.score.combo })
      this.shots.push({ x, y, firedAtMs: this.elapsedMs, outcome: 'hit' })
      return 'hit'
    }

    this.breakCombo()
    this.score = applyFriendlyHit(this.score)
    this.events.push({
      type: 'friendlyHit',
      target: hit,
      penalty: GAME_CONFIG.friendlyPenalty,
    })
    this.shots.push({ x, y, firedAtMs: this.elapsedMs, outcome: 'friendly' })
    return 'friendlyHit'
  }

  /** Returns queued events and clears the queue. */
  drainEvents(): EngineEvent[] {
    const drained = this.events
    this.events = []
    return drained
  }

  snapshot(): Snapshot {
    return {
      ...this.score,
      elapsedMs: this.elapsedMs,
      remainingMs: Math.max(0, this.durationMs - this.elapsedMs),
      progress: this.progress,
      running: !this.ended,
      targets: this.targets,
      shots: this.shots,
    }
  }

  /** Ends the round immediately; used when the player leaves or the dev panel forces it. */
  stop(): void {
    if (this.ended) return
    this.ended = true
    this.events.push({ type: 'end' })
  }

  /** Dev helper: drop a specific creature type onto a free anchor. */
  forceSpawn(allegiance: 'hostile' | 'friendly'): void {
    const target = createTarget(
      this.nextTargetId,
      this.progress,
      this.elapsedMs,
      this.targets,
      this.rng,
    )
    if (!target) return
    this.nextTargetId += 1
    this.targets.push({ ...target, allegiance, creatureId: target.creatureId })
  }

  // --- internals ----------------------------------------------------------

  private breakCombo(): void {
    if (this.score.combo > 0) {
      this.events.push({ type: 'comboBreak', from: this.score.combo })
    }
  }

  private spawnDue(): void {
    const { maxActive } = difficultyAt(this.progress)
    const alive = this.targets.filter((t) => t.phase !== 'struck')

    if (this.elapsedMs < this.nextSpawnAtMs || alive.length >= maxActive) return

    const target = createTarget(
      this.nextTargetId,
      this.progress,
      this.elapsedMs,
      this.targets,
      this.rng,
    )
    this.nextSpawnAtMs = this.elapsedMs + nextSpawnDelay(this.progress, this.rng)
    if (!target) return

    this.nextTargetId += 1
    this.targets.push(target)
  }

  private expireTargets(): void {
    const remaining: Target[] = []

    for (const target of this.targets) {
      const age = this.elapsedMs - target.spawnedAtMs

      if (target.phase === 'struck') {
        // Hold briefly so the renderer can play the death beat.
        if (age - (target.struckAtMs! - target.spawnedAtMs) < 320) remaining.push(target)
        continue
      }

      if (age >= target.lifetimeMs) {
        if (target.allegiance === 'hostile') {
          this.breakCombo()
          this.score = applyEscape(this.score)
          this.events.push({ type: 'escape', target })
        } else {
          const points = sparePointsFor(this.score.combo)
          this.score = applySpare(this.score)
          this.events.push({ type: 'spare', target, points })
        }
        continue
      }

      target.phase =
        age < GAME_CONFIG.emergeMs
          ? 'emerging'
          : age > target.lifetimeMs - GAME_CONFIG.retreatMs
            ? 'retreating'
            : 'exposed'

      remaining.push(target)
    }

    this.targets = remaining
  }

  private pruneShots(): void {
    const cutoff = this.elapsedMs - 600
    this.shots = this.shots.filter((shot) => shot.firedAtMs > cutoff)
  }

  /** Topmost target whose hit circle contains the tap. */
  private targetAt(x: number, y: number): Target | undefined {
    const radius = GAME_CONFIG.targetRadius + GAME_CONFIG.tapSlop

    for (let i = this.targets.length - 1; i >= 0; i -= 1) {
      const target = this.targets[i]
      if (target.phase === 'struck') continue

      const dx = target.x - x
      const dy = target.y - y
      if (dx * dx + dy * dy <= radius * radius) return target
    }

    return undefined
  }
}
