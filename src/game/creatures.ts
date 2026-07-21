/**
 * Creature roster. Every entry maps to a sprite in `sprites.ts`; drop a real
 * image path into `art` to override the pixel sprite without touching callers.
 */

export type Allegiance = 'hostile' | 'friendly'

export interface Creature {
  id: string
  name: string
  allegiance: Allegiance
  /** Plate colour behind the sprite on briefing cards. */
  tint: string
  art?: string
}

export const HOSTILES: Creature[] = [
  { id: 'minotaur', name: 'Minotaur', allegiance: 'hostile', tint: '#3b1f18' },
  { id: 'gryphon', name: 'Gryphon', allegiance: 'hostile', tint: '#3a2f18' },
  { id: 'manticore', name: 'Manticore', allegiance: 'hostile', tint: '#3d1d15' },
  { id: 'hydra', name: 'Hydra', allegiance: 'hostile', tint: '#152e1c' },
]

export const FRIENDLIES: Creature[] = [
  { id: 'stag', name: 'Stag', allegiance: 'friendly', tint: '#2a2417' },
  { id: 'rabbit', name: 'Rabbit', allegiance: 'friendly', tint: '#23282a' },
  { id: 'fawn', name: 'Fawn', allegiance: 'friendly', tint: '#2c2418' },
  { id: 'owl', name: 'Owl', allegiance: 'friendly', tint: '#221d14' },
]

export const ALL_CREATURES: Creature[] = [...HOSTILES, ...FRIENDLIES]

const BY_ID = new Map(ALL_CREATURES.map((creature) => [creature.id, creature]))

export function creatureById(id: string): Creature {
  const creature = BY_ID.get(id)
  if (!creature) throw new Error(`Unknown creature: ${id}`)
  return creature
}
