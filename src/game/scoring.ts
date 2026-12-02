import { GAME_CONFIG } from './config'
import type { ScoreState } from './types'

export const INITIAL_SCORE: ScoreState = {
  score: 0,
  combo: 0,
  bestStreak: 0,
  kills: 0,
  misses: 0,
  friendlyHits: 0,
}

/** The multiplier the HUD shows and every reward uses at the given combo. */
export function multiplierFor(combo: number): number {
  return Math.min(combo + 1, GAME_CONFIG.maxCombo)
}

/** Points awarded for the next hostile hit at the given combo. */
export function pointsFor(combo: number): number {
  return GAME_CONFIG.hostileBasePoints * multiplierFor(combo)
}

/** Points awarded for a friendly that retreats untouched at the given combo. */
export function sparePointsFor(combo: number): number {
  return GAME_CONFIG.friendlySparePoints * multiplierFor(combo)
}

export function applyHostileHit(state: ScoreState): ScoreState {
  const combo = Math.min(state.combo + 1, GAME_CONFIG.maxCombo)
  return {
    ...state,
    score: state.score + pointsFor(state.combo),
    combo,
    bestStreak: Math.max(state.bestStreak, combo),
    kills: state.kills + 1,
  }
}

/** Friendlies cost points and the whole streak. */
export function applyFriendlyHit(state: ScoreState): ScoreState {
  return {
    ...state,
    score: Math.max(0, state.score - GAME_CONFIG.friendlyPenalty),
    combo: 0,
    friendlyHits: state.friendlyHits + 1,
  }
}

/** A friendly that retreated untouched: multiplied like a hit, but the combo stays put. */
export function applySpare(state: ScoreState): ScoreState {
  return { ...state, score: state.score + sparePointsFor(state.combo) }
}

/** An arrow that hits nothing. */
export function applyMiss(state: ScoreState): ScoreState {
  return { ...state, combo: 0, misses: state.misses + 1 }
}

/** A hostile that retreated untouched. */
export function applyEscape(state: ScoreState): ScoreState {
  return { ...state, combo: 0 }
}

export function accuracy(state: ScoreState): number {
  const shots = state.kills + state.misses + state.friendlyHits
  return shots === 0 ? 0 : Math.round((state.kills / shots) * 100)
}
