import { BUSH_SPOTS, CANOPY_SPOTS, SCENE_H, SCENE_W, TRUNK_SPOTS } from './scene'
import type { Anchor } from './types'

/**
 * Spawn points derived from the painted scene, so every creature emerges from
 * a bush or the canopy rather than from empty air. Coordinates are normalised.
 */

function fromScene(
  id: string,
  kind: Anchor['kind'],
  spot: { x: number; y: number },
  cover: Anchor['cover'],
): Anchor {
  return { id, kind, x: spot.x / SCENE_W, y: spot.y / SCENE_H, cover }
}

export const ANCHORS: Anchor[] = [
  ...CANOPY_SPOTS.map((spot, i) =>
    fromScene(`canopy-${i}`, 'canopy', spot, 'above'),
  ),
  // Perched on the trunks, in full view — the hardest to react to.
  ...TRUNK_SPOTS.map((spot, i) => fromScene(`trunk-${i}`, 'trunk', spot, 'none')),
  ...BUSH_SPOTS.map((spot, i) => fromScene(`bush-${i}`, 'bush', spot, 'below')),
]

const BY_ID = new Map(ANCHORS.map((anchor) => [anchor.id, anchor]))

export function anchorById(id: string): Anchor | undefined {
  return BY_ID.get(id)
}
