import { readJson, removeKey, writeJson } from '../../utils/storage'
import type { LeaderboardEntry } from '../types'

/** Stand-in for the Supabase tables until the real backend is wired up. */

const CODES_KEY = 'bowlaga.mock.codes'
const SCORES_KEY = 'bowlaga.mock.scores'

const CODE_WORDS = [
  'ARTEMIS', 'APOLLO', 'ATHENA', 'HERMES', 'HESTIA',
  'DEMETER', 'HERA', 'ARES', 'HADES', 'IRIS',
  'SELENE', 'EOS', 'NYX', 'PAN', 'ORION',
  'DAPHNE', 'CALLISTO', 'THALIA', 'CLIO', 'ERATO',
  'LAUREL', 'OLIVE', 'CYPRESS', 'MYRTLE', 'ACANTHUS',
]

/** The 25 event codes, mirroring the access-code table. */
export const MOCK_CODES: string[] = CODE_WORDS.map(
  (word, i) => `${word}${String(i + 1).padStart(2, '0')}`,
)

export interface StoredScore extends LeaderboardEntry {
  createdAt: number
  runId?: string
}

const SEED_SCORES: StoredScore[] = [
  { playerId: 'seed-1', displayName: 'Nicko', score: 8400, bestStreak: 14, rank: 0, createdAt: 0 },
  { playerId: 'seed-2', displayName: 'Aryl', score: 7250, bestStreak: 11, rank: 0, createdAt: 0 },
  { playerId: 'seed-3', displayName: 'Dane', score: 6100, bestStreak: 9, rank: 0, createdAt: 0 },
  { playerId: 'seed-4', displayName: 'Shane', score: 4900, bestStreak: 8, rank: 0, createdAt: 0 },
  { playerId: 'seed-5', displayName: 'Ewan', score: 3300, bestStreak: 6, rank: 0, createdAt: 0 },
]

export function getUsedCodes(): string[] {
  return readJson<string[]>(CODES_KEY, [])
}

export function markCodeUsed(code: string): void {
  const used = new Set(getUsedCodes())
  used.add(code)
  writeJson(CODES_KEY, [...used])
}

export function getScores(): StoredScore[] {
  return readJson<StoredScore[]>(SCORES_KEY, SEED_SCORES)
}

/** Ignores a repeat write for a run already recorded. */
export function addScore(entry: StoredScore): void {
  const scores = getScores()
  if (entry.runId && scores.some((s) => s.runId === entry.runId)) return
  writeJson(SCORES_KEY, [...scores, entry])
}

/** Ranks by score, then by streak, then by who arrived first. */
export function rankedScores(): StoredScore[] {
  return [...getScores()]
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.bestStreak - a.bestStreak ||
        a.createdAt - b.createdAt,
    )
    .map((entry, i) => ({ ...entry, rank: i + 1 }))
}

export function resetMockData(): void {
  removeKey(CODES_KEY)
  removeKey(SCORES_KEY)
}
