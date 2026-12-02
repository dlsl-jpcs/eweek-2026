import type { Allegiance } from './creatures'

export type AnchorKind = 'canopy' | 'trunk' | 'bush'

/** Which side of the creature the renderer covers with foliage. */
export type Cover = 'above' | 'below' | 'none'

export interface Anchor {
  id: string
  kind: AnchorKind
  /** Normalised 0–1 position inside the virtual play area. */
  x: number
  y: number
  cover: Cover
}

export type TargetPhase = 'emerging' | 'exposed' | 'retreating' | 'struck'

export interface Target {
  id: number
  creatureId: string
  allegiance: Allegiance
  anchorId: string
  /** Virtual-space centre. */
  x: number
  y: number
  cover: Cover
  spawnedAtMs: number
  lifetimeMs: number
  phase: TargetPhase
  /** Set when struck, so the renderer can play the death beat. */
  struckAtMs?: number
}

export interface ScoreState {
  score: number
  combo: number
  bestStreak: number
  kills: number
  misses: number
  friendlyHits: number
}

export type EngineEvent =
  | { type: 'hit'; target: Target; points: number; combo: number }
  | { type: 'friendlyHit'; target: Target; penalty: number }
  | { type: 'miss'; x: number; y: number }
  | { type: 'escape'; target: Target }
  | { type: 'spare'; target: Target; points: number }
  | { type: 'comboBreak'; from: number }
  | { type: 'end' }

export interface Shot {
  x: number
  y: number
  firedAtMs: number
  outcome: 'hit' | 'friendly' | 'miss'
}

export interface Snapshot extends ScoreState {
  elapsedMs: number
  remainingMs: number
  /** 0 → 1 across the round; drives every difficulty ramp. */
  progress: number
  running: boolean
  targets: Target[]
  shots: Shot[]
}
