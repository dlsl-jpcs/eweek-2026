import type { Creature } from '../../game/creatures'
import { spriteDataUrl } from '../../game/sprites'

/** Creature portrait: pixel sprite on a tinted plate. */
export function CreatureBadge({
  creature,
  size = 56,
}: {
  creature: Creature
  size?: number
}) {
  return (
    <div
      className="grid place-items-center border-2 border-black/50"
      style={{ width: size, height: size, background: creature.tint }}
    >
      <img
        src={creature.art ?? spriteDataUrl(creature.id)}
        alt=""
        className="pixelated"
        style={{ width: size - 8, height: size - 8 }}
      />
    </div>
  )
}
