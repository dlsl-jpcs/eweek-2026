/**
 * Creature roster. Every entry maps to a sprite in `sprites.ts`; drop a real
 * image path into `art` to override the pixel sprite without touching callers.
 */

export type Allegiance = "hostile" | "friendly";

export interface Creature {
  id: string;
  name: string;
  allegiance: Allegiance;
  /** Plate colour behind the sprite on briefing cards. */
  tint: string;
  art?: string;
}

export const HOSTILES: Creature[] = [
  {
    id: "enemy1",
    name: "Enemy 1",
    allegiance: "hostile",
    tint: "#3b1f18",
    art: "/images/sprites/enemies/enemy1.png",
  },
  {
    id: "enemy2",
    name: "Enemy 2",
    allegiance: "hostile",
    tint: "#3a2f18",
    art: "/images/sprites/enemies/enemy2.png",
  },
  {
    id: "enemy3",
    name: "Enemy 3",
    allegiance: "hostile",
    tint: "#3d1d15",
    art: "/images/sprites/enemies/enemy3.png",
  },
  {
    id: "enemy4",
    name: "Enemy 4",
    allegiance: "hostile",
    tint: "#152e1c",
    art: "/images/sprites/enemies/enemy4.png",
  },
  {
    id: "enemy5",
    name: "Enemy 5",
    allegiance: "hostile",
    tint: "#3a271c",
    art: "/images/sprites/enemies/enemy5.png",
  },
  {
    id: "enemy6",
    name: "Enemy 6",
    allegiance: "hostile",
    tint: "#3a241b",
    art: "/images/sprites/enemies/enemy6.png",
  },
];

export const FRIENDLIES: Creature[] = [
  {
    id: "friendly1",
    name: "Friend 1",
    allegiance: "friendly",
    tint: "#2a2417",
    art: "/images/sprites/friendlies/friendly1.png",
  },
  {
    id: "friendly2",
    name: "Friend 2",
    allegiance: "friendly",
    tint: "#23282a",
    art: "/images/sprites/friendlies/friendly2.png",
  },
  {
    id: "friendly3",
    name: "Friend 3",
    allegiance: "friendly",
    tint: "#2c2418",
    art: "/images/sprites/friendlies/friendly3.png",
  },
  {
    id: "friendly4",
    name: "Friend 4",
    allegiance: "friendly",
    tint: "#221d14",
    art: "/images/sprites/friendlies/friendly4.png",
  },
  {
    id: "friendly5",
    name: "Friend 5",
    allegiance: "friendly",
    tint: "#1f2416",
    art: "/images/sprites/friendlies/friendly5.png",
  },
];

export const ALL_CREATURES: Creature[] = [...HOSTILES, ...FRIENDLIES];

const BY_ID = new Map(ALL_CREATURES.map((creature) => [creature.id, creature]));

export function creatureById(id: string): Creature {
  const creature = BY_ID.get(id);
  if (!creature) throw new Error(`Unknown creature: ${id}`);
  return creature;
}
