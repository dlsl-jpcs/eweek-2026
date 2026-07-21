import { createRng, type Rng } from './rng'

/**
 * Procedural pixel-art forest. Painted once into a small offscreen buffer and
 * blitted upscaled with smoothing off, so it reads as real chunky pixel art.
 * Swap for authored artwork by replacing paintForest with an image draw.
 */

export type SceneVariant = 'menu' | 'play'

/** Logical pixel-art resolution. Kept at 1:2 to match the engine's play area. */
export const SCENE_W = 180
export const SCENE_H = 360

const P = {
  skyTop: '#4fb0e6',
  skyBottom: '#c6e9f7',
  cloud: '#ffffff',
  cloudShade: '#d8ecf7',

  ridgeFar: '#93aecb',
  ridgeNear: '#6d8cb0',
  snow: '#e8f2fa',

  fall: '#eaf8ff',
  fallDeep: '#9ed4ee',
  water: '#57aede',

  hazeFar: '#5d8f7a',
  hazeMid: '#3f7a5c',
  forestMid: '#2f6b46',

  leafDark: '#1d4a29',
  leafBase: '#2b6733',
  leafMid: '#3c8641',
  leafLit: '#57a94e',

  trunk: '#6d4b2b',
  trunkLit: '#835b34',
  trunkDark: '#472f1c',
  moss: '#4c7c39',

  grassLit: '#57ad46',
  grass: '#46963c',
  grassDark: '#2f6b2c',
  dirt: '#8a6a3e',
  dirtDark: '#6f5330',

  accentRed: '#d24a4a',
  accentWhite: '#f4f4e8',
} as const

/** Trunk layout for the gameplay scene, in scene pixels. */
const PLAY_TRUNKS = [
  { x: 4, width: 20 },
  { x: 78, width: 24 },
  { x: 152, width: 22 },
]

const MENU_TRUNKS = [
  { x: 2, width: 18 },
  { x: 156, width: 22 },
]

/** Bushes that creatures rise from. Shared with the spawn anchors. */
export const BUSH_SPOTS = [
  { x: 46, y: 254 },
  { x: 126, y: 248 },
  { x: 30, y: 300 },
  { x: 90, y: 316 },
  { x: 142, y: 304 },
  { x: 66, y: 276 },
  { x: 158, y: 272 },
] as const

/** Gaps in the canopy where creatures peer down. */
export const CANOPY_SPOTS = [
  { x: 42, y: 60 },
  { x: 112, y: 54 },
  { x: 140, y: 66 },
] as const

/** Perches on the trunks themselves, filling the middle of the screen. */
export const TRUNK_SPOTS = [
  { x: 14, y: 138 },
  { x: 90, y: 118 },
  { x: 163, y: 160 },
  { x: 14, y: 196 },
  { x: 163, y: 100 },
] as const

export const GROUND_Y = 236

export function createSceneBuffer(variant: SceneVariant, seed: string) {
  const buffer = document.createElement('canvas')
  buffer.width = SCENE_W
  buffer.height = SCENE_H

  const ctx = buffer.getContext('2d')
  if (ctx) paintForest(ctx, createRng(`${variant}:${seed}`), variant)

  return buffer
}

/** Upscales the buffer to fill the destination canvas, preserving hard pixels. */
export function blitScene(
  ctx: CanvasRenderingContext2D,
  buffer: HTMLCanvasElement,
  width: number,
  height: number,
) {
  ctx.imageSmoothingEnabled = false

  const scale = Math.max(width / SCENE_W, height / SCENE_H)
  const w = SCENE_W * scale
  const h = SCENE_H * scale
  ctx.drawImage(buffer, (width - w) / 2, (height - h) / 2, w, h)
}

function paintForest(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  variant: SceneVariant,
) {
  const horizon = variant === 'menu' ? 210 : GROUND_Y

  paintSky(ctx, rng)
  paintRidges(ctx, rng, horizon)
  if (variant === 'menu') paintWaterfall(ctx, horizon)
  paintDistantForest(ctx, rng, horizon)
  paintGround(ctx, rng, horizon, variant)
  paintTrunks(ctx, rng, horizon, variant)
  if (variant === 'play') {
    for (const spot of BUSH_SPOTS) bush(ctx, spot.x, spot.y, 26, rng)
  } else {
    for (const spot of [{ x: 24, y: 290 }, { x: 150, y: 302 }]) {
      bush(ctx, spot.x, spot.y, 24, rng)
    }
  }
  paintScatter(ctx, rng, horizon)
  paintOverhead(ctx, rng)
  paintVignette(ctx)
}

// --- sky and distance -----------------------------------------------------

function paintSky(ctx: CanvasRenderingContext2D, rng: Rng) {
  const bands = 22
  const skyHeight = SCENE_H * 0.72
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = mix(P.skyTop, P.skyBottom, i / (bands - 1))
    ctx.fillRect(0, (i * skyHeight) / bands, SCENE_W, skyHeight / bands + 1)
  }

  for (let i = 0; i < 4; i += 1) {
    cloud(ctx, rng.int(SCENE_W) - 10, 30 + rng.int(80), 14 + rng.int(18))
  }
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = P.cloudShade
  ctx.fillRect(x, y + 3, w, 3)
  ctx.fillStyle = P.cloud
  ctx.fillRect(x, y, w, 3)
  ctx.fillRect(x + 3, y - 3, w - 9, 3)
  ctx.fillRect(x + 8, y - 6, w - 16, 3)
}

function paintRidges(ctx: CanvasRenderingContext2D, rng: Rng, horizon: number) {
  const layers = [
    { color: P.ridgeFar, base: horizon - 38, height: 66, snow: true },
    { color: P.ridgeNear, base: horizon - 18, height: 50, snow: false },
  ]

  for (const layer of layers) {
    let x = -12
    while (x < SCENE_W + 12) {
      const w = 20 + rng.int(26)
      const h = layer.height * (0.55 + rng.next() * 0.6)
      ctx.fillStyle = layer.color
      peak(ctx, x, layer.base, w, h)
      if (layer.snow && h > 42) {
        ctx.fillStyle = P.snow
        peak(ctx, x + w * 0.55, layer.base - h * 0.62, w * 0.42, h * 0.3)
      }
      x += w * 0.72
    }
    ctx.fillStyle = layer.color
    ctx.fillRect(0, layer.base, SCENE_W, 8)
  }
}

function paintWaterfall(ctx: CanvasRenderingContext2D, horizon: number) {
  const x = SCENE_W / 2 - 5
  const top = horizon - 92

  ctx.fillStyle = P.fallDeep
  ctx.fillRect(x - 2, top, 15, horizon - top - 14)
  ctx.fillStyle = P.fall
  ctx.fillRect(x + 1, top, 4, horizon - top - 14)
  ctx.fillRect(x + 7, top + 8, 3, horizon - top - 26)

  ctx.fillStyle = P.water
  ctx.fillRect(x - 9, horizon - 16, 30, 8)
  ctx.fillStyle = P.fall
  ctx.fillRect(x - 5, horizon - 15, 6, 2)
}

/** Hazy conifer bands so the middle distance is not empty sky. */
function paintDistantForest(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  horizon: number,
) {
  const bands = [
    { color: P.hazeFar, base: horizon - 8, step: 6, min: 14, max: 26 },
    { color: P.hazeMid, base: horizon + 1, step: 8, min: 18, max: 32 },
    { color: P.forestMid, base: horizon + 10, step: 11, min: 22, max: 38 },
  ]

  for (const band of bands) {
    ctx.fillStyle = band.color
    for (let x = -8; x < SCENE_W + 8; x += band.step) {
      conifer(ctx, x, band.base, band.step * 0.85, band.min + rng.int(band.max - band.min))
    }
    ctx.fillRect(0, band.base - 1, SCENE_W, 4)
  }
}

// --- ground ---------------------------------------------------------------

function paintGround(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  horizon: number,
  variant: SceneVariant,
) {
  const top = horizon + 12

  ctx.fillStyle = P.grass
  ctx.fillRect(0, top, SCENE_W, SCENE_H - top)

  // Depth bands: brighter near the horizon, darker underfoot.
  ctx.fillStyle = P.grassLit
  ctx.fillRect(0, top, SCENE_W, 12)
  ctx.fillStyle = P.grassDark
  ctx.fillRect(0, SCENE_H - 40, SCENE_W, 40)

  if (variant === 'menu') {
    for (let y = top; y < SCENE_H; y += 2) {
      const t = (y - top) / (SCENE_H - top)
      const width = 10 + t * t * 82
      const centre = SCENE_W / 2 + Math.sin(t * 2.2) * 12
      ctx.fillStyle = P.dirtDark
      ctx.fillRect(centre - width / 2, y, width, 2)
      ctx.fillStyle = P.dirt
      ctx.fillRect(centre - width / 2 + 2, y, Math.max(0, width - 4), 2)
    }
  }

  // Sparse, evenly spaced blades — texture without noise.
  ctx.fillStyle = P.grassDark
  for (let y = top + 8; y < SCENE_H - 4; y += 10) {
    for (let x = 4 + rng.int(6); x < SCENE_W; x += 14 + rng.int(8)) {
      ctx.fillRect(x, y, 1, 3)
      ctx.fillRect(x + 2, y + 1, 1, 2)
    }
  }
}

/** A single tidy bush: solid silhouette, lit crown, dark base. */
function bush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  rng: Rng,
) {
  const w = width + rng.int(6)
  const h = Math.round(w * 0.55)
  const x = Math.round(cx - w / 2)
  const y = Math.round(cy - h / 2)

  ctx.fillStyle = P.leafDark
  ctx.fillRect(x + 2, y + 2, w - 4, h)
  ctx.fillRect(x, y + 5, w, h - 6)

  ctx.fillStyle = P.leafBase
  ctx.fillRect(x + 3, y + 2, w - 6, h - 4)
  ctx.fillRect(x + 1, y + 5, w - 2, h - 8)

  ctx.fillStyle = P.leafMid
  ctx.fillRect(x + 5, y + 3, Math.round(w * 0.34), 4)
  ctx.fillRect(x + Math.round(w * 0.55), y + 5, Math.round(w * 0.26), 3)

  ctx.fillStyle = P.leafLit
  ctx.fillRect(x + 6, y + 3, 4, 2)
  ctx.fillRect(x + Math.round(w * 0.6), y + 5, 3, 2)
}

function paintScatter(ctx: CanvasRenderingContext2D, rng: Rng, horizon: number) {
  const top = horizon + 24

  for (let i = 0; i < 6; i += 1) {
    const x = 6 + rng.int(SCENE_W - 14)
    const y = top + rng.int(SCENE_H - top - 14)

    if (rng.chance(0.5)) {
      ctx.fillStyle = P.accentWhite
      ctx.fillRect(x + 1, y + 3, 2, 3)
      ctx.fillStyle = P.accentRed
      ctx.fillRect(x, y, 5, 3)
      ctx.fillStyle = P.accentWhite
      ctx.fillRect(x + 1, y + 1, 1, 1)
    } else {
      ctx.fillStyle = '#8b8f8a'
      ctx.fillRect(x, y + 1, 6, 3)
      ctx.fillStyle = '#a9ada6'
      ctx.fillRect(x + 1, y, 4, 2)
    }
  }
}

// --- trees ----------------------------------------------------------------

function paintTrunks(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  horizon: number,
  variant: SceneVariant,
) {
  const trunks = variant === 'menu' ? MENU_TRUNKS : PLAY_TRUNKS

  for (const tree of trunks) {
    paintTrunk(ctx, rng, tree.x, tree.width, horizon + 34 + rng.int(22))
  }
}

function paintTrunk(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  x: number,
  width: number,
  base: number,
) {
  for (let y = 0; y < base; y += 1) {
    // Slight taper: wider at the root.
    const grow = Math.round((y / base) * 3)
    const left = x - grow
    const w = width + grow * 2

    ctx.fillStyle = P.trunk
    ctx.fillRect(left, y, w, 1)
    ctx.fillStyle = P.trunkLit
    ctx.fillRect(left + 2, y, 3, 1)
    ctx.fillStyle = P.trunkDark
    ctx.fillRect(left, y, 2, 1)
    ctx.fillRect(left + w - 3, y, 3, 1)
  }

  // Bark grain and a couple of knots.
  ctx.fillStyle = P.trunkDark
  for (let y = 10; y < base - 10; y += 16 + rng.int(14)) {
    ctx.fillRect(x + 4 + rng.int(Math.max(1, width - 9)), y, 2, 5 + rng.int(4))
  }
  for (let i = 0; i < 2; i += 1) {
    const y = 40 + rng.int(Math.max(1, base - 80))
    ctx.fillStyle = P.trunkDark
    ctx.fillRect(x + 4 + rng.int(Math.max(1, width - 12)), y, 5, 4)
  }

  // Flared, mossy roots.
  ctx.fillStyle = P.trunk
  ctx.fillRect(x - 5, base - 7, width + 10, 7)
  ctx.fillStyle = P.trunkDark
  ctx.fillRect(x - 5, base - 2, width + 10, 2)
  ctx.fillStyle = P.moss
  ctx.fillRect(x - 4, base - 7, 5, 2)
  ctx.fillRect(x + width + 1, base - 6, 4, 2)
}

/** Single cohesive canopy across the top, with gaps where creatures appear. */
function paintOverhead(ctx: CanvasRenderingContext2D, rng: Rng) {
  ctx.fillStyle = P.leafDark
  ctx.fillRect(0, 0, SCENE_W, 26)

  // Ragged lower edge.
  for (let x = 0; x < SCENE_W; x += 4) {
    const drop = 4 + rng.int(12)
    ctx.fillStyle = P.leafDark
    ctx.fillRect(x, 26, 4, drop)
  }

  ctx.fillStyle = P.leafBase
  for (let x = 0; x < SCENE_W; x += 6) {
    ctx.fillRect(x, 6 + rng.int(4), 5, 12 + rng.int(8))
  }

  ctx.fillStyle = P.leafMid
  for (let x = 2; x < SCENE_W; x += 11) {
    ctx.fillRect(x, 2 + rng.int(4), 6, 6)
  }

  ctx.fillStyle = P.leafLit
  for (let x = 4; x < SCENE_W; x += 15) {
    ctx.fillRect(x, 1 + rng.int(3), 4, 3)
  }
}

function paintVignette(ctx: CanvasRenderingContext2D) {
  ctx.save()
  for (let i = 0; i < 8; i += 1) {
    ctx.globalAlpha = 0.045
    ctx.fillStyle = '#04140b'
    ctx.fillRect(0, 0, i + 1, SCENE_H)
    ctx.fillRect(SCENE_W - i - 1, 0, i + 1, SCENE_H)
  }
  ctx.restore()
}

// --- primitives -----------------------------------------------------------

/** Stepped mountain peak — no antialiasing, so silhouettes stay blocky. */
function peak(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  halfWidth: number,
  height: number,
) {
  const steps = Math.max(3, Math.round(height / 3))
  for (let i = 0; i < steps; i += 1) {
    const t = i / steps
    const w = halfWidth * 2 * (1 - t)
    ctx.fillRect(x + halfWidth - w / 2, base - height * t, w, height / steps + 1)
  }
}

function conifer(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  halfWidth: number,
  height: number,
) {
  const steps = Math.max(4, Math.round(height / 4))
  for (let i = 0; i < steps; i += 1) {
    const t = i / steps
    const w = halfWidth * 2 * (1 - t * 0.92)
    ctx.fillRect(x + halfWidth - w / 2, base - height * t, w, height / steps + 1)
  }
}

function mix(a: string, b: string, t: number): string {
  const pa = parseHex(a)
  const pb = parseHex(b)
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Foreground bush drawn by the renderer so creatures can hide behind it. */
export const COVER_PALETTE = {
  dark: P.leafDark,
  base: P.leafBase,
  mid: P.leafMid,
  lit: P.leafLit,
} as const
