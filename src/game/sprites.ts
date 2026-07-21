/**
 * 16×16 pixel sprites, authored as character grids. `.` is transparent and
 * every other character indexes the sprite's palette. Drawn straight to the
 * game canvas and rasterised to data URLs for the briefing cards, so both
 * always show the same creature.
 */

export interface PixelSprite {
  rows: string[]
  palette: Record<string, string>
}

export const SPRITE_SIZE = 16

const HOSTILE_EYE = '#ff3b3b'
const BONE = '#e8dcc0'

export const SPRITES: Record<string, PixelSprite> = {
  minotaur: {
    palette: { H: BONE, h: '#8a5a34', b: '#5e3a20', R: HOSTILE_EYE, S: '#3a2414' },
    rows: [
      '................',
      '..H..........H..',
      '..HH........HH..',
      '...HH......HH...',
      '....hhhhhhhh....',
      '...hhhhhhhhhh...',
      '...hRhhhhhhRh...',
      '...hhhSShhhhh...',
      '..bbbbbbbbbbbb..',
      '.bbbbbbbbbbbbbb.',
      '.bb.bbbbbbbb.bb.',
      '.bb.bbbbbbbb.bb.',
      '....bbbbbbbb....',
      '....bb....bb....',
      '....bb....bb....',
      '...HH......HH...',
    ],
  },

  gryphon: {
    palette: {
      f: '#e6d59a',
      w: '#b9955a',
      b: '#8a6a33',
      Y: '#f2a92c',
      R: HOSTILE_EYE,
      t: '#8a6a33',
    },
    rows: [
      '................',
      '.....ffff.......',
      '....ffffff......',
      '....fRffRf......',
      '....ffYYff......',
      '.....fYYf.......',
      '..wwffffffww....',
      '.wwwwffffwwww...',
      '.wwwwbbbbwwww...',
      '..wwbbbbbbww....',
      '....bbbbbbbb....',
      '....bbbbbbbb....',
      '....bb..bb..t...',
      '....bb..bb..tt..',
      '...Ybb..bbY.....',
      '................',
    ],
  },

  manticore: {
    palette: {
      m: '#8c3a1e',
      f: '#c9702f',
      b: '#a8501f',
      W: '#f0d7a8',
      R: HOSTILE_EYE,
      s: '#3f2a44',
      Y: '#3a2414',
    },
    rows: [
      '................',
      '...mm......mm...',
      '..mmmmmmmmmmmm..',
      '..mmffffffffmm..',
      '..mmfRffffRfmm..',
      '..mmffWWWWffmm..',
      '..mmmffffffmmm..',
      '...mmmmmmmmmm...',
      '....bbbbbbbb..s.',
      '...bbbbbbbbb.ss.',
      '...bbbbbbbbbss..',
      '....bbbbbbbb....',
      '....bb..bb......',
      '....bb..bb......',
      '...Ybb..bbY.....',
      '................',
    ],
  },

  hydra: {
    palette: { g: '#4fae5a', G: '#2f7d3f', R: HOSTILE_EYE, t: '#2f7d3f' },
    rows: [
      '.g....g....g....',
      'ggg..ggg..ggg...',
      'gRg..gRg..gRg...',
      'ggg..ggg..ggg...',
      '.g....g....g....',
      '.g....g....g....',
      '..g...g...g.....',
      '...ggggggg......',
      '..ggggggggg.....',
      '.GGGGGGGGGGG....',
      '.GGGGGGGGGGG..t.',
      '..GGGGGGGGG..tt.',
      '...GGGGGGG..tt..',
      '...GG...GG......',
      '..GG.....GG.....',
      '................',
    ],
  },

  stag: {
    palette: { a: BONE, h: '#b07c46', b: '#96683a', E: '#2b1a10', t: '#c9a06a' },
    rows: [
      '..a..a...a..a...',
      '...a.a...a.a....',
      '....aa...aa.....',
      '.....a...a......',
      '.....hhhhh......',
      '.....hEhEh......',
      '.....hhhhh......',
      '......hhh.......',
      '...bbbbbbbb.....',
      '..bbbbbbbbbb..t.',
      '..bbbbbbbbbb.tt.',
      '...bbbbbbbb.....',
      '...b.b..b.b.....',
      '...b.b..b.b.....',
      '...b.b..b.b.....',
      '................',
    ],
  },

  rabbit: {
    palette: { w: '#f0efe6', p: '#e6a8b4', E: '#2b1a10' },
    rows: [
      '...w....w.......',
      '..wpw..wpw......',
      '..wpw..wpw......',
      '..www..www......',
      '...wwwwww.......',
      '...wEwwEw.......',
      '...wwppww.......',
      '..wwwwwwww......',
      '.wwwwwwwwww.....',
      '.wwwwwwwwwww..w.',
      '.wwwwwwwwwww.ww.',
      '..wwwwwwwww..w..',
      '..ww....ww......',
      '..ww....ww......',
      '.www....www.....',
      '................',
    ],
  },

  fawn: {
    palette: {
      e: '#c9a06a',
      h: '#d09a5e',
      b: '#c08a4e',
      s: '#f2e2c0',
      n: '#2b1a10',
      E: '#2b1a10',
      t: '#f2e2c0',
    },
    rows: [
      '................',
      '....e.....e.....',
      '....ee...ee.....',
      '.....hhhhh......',
      '.....hEhEh......',
      '.....hhnhh......',
      '......hhh.......',
      '...bbbbbbbb.....',
      '..bbsbbbbsbb..t.',
      '..bbbbsbbbbb.tt.',
      '..bbsbbbbsbb....',
      '...bbbbbbbb.....',
      '...b.b..b.b.....',
      '...b.b..b.b.....',
      '...b.b..b.b.....',
      '................',
    ],
  },

  owl: {
    palette: {
      o: '#8a6a44',
      W: '#f0e6cf',
      E: '#2b1a10',
      Y: '#f2a92c',
      b: '#c9a877',
    },
    rows: [
      '................',
      '...oo......oo...',
      '...ooo....ooo...',
      '..oooooooooooo..',
      '..ooWWWooWWWoo..',
      '..ooWEWooWEWoo..',
      '..ooWWWYYWWWoo..',
      '..oooooYYooooo..',
      '..oooooooooooo..',
      '..oobbbbbbbboo..',
      '..oobbbbbbbboo..',
      '...oobbbbbboo...',
      '....oooooooo....',
      '.....YY..YY.....',
      '................',
      '................',
    ],
  },
}

/** Draws a sprite centred on (cx, cy) at the given pixel scale. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: PixelSprite,
  cx: number,
  cy: number,
  pixelSize: number,
) {
  const origin = (SPRITE_SIZE * pixelSize) / 2

  for (let y = 0; y < sprite.rows.length; y += 1) {
    const row = sprite.rows[y]
    for (let x = 0; x < row.length; x += 1) {
      const color = sprite.palette[row[x]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(
        Math.round(cx - origin + x * pixelSize),
        Math.round(cy - origin + y * pixelSize),
        Math.ceil(pixelSize),
        Math.ceil(pixelSize),
      )
    }
  }
}

const dataUrlCache = new Map<string, string>()

/** Rasterises a sprite once, for use in <img> tags. */
export function spriteDataUrl(id: string): string {
  const cached = dataUrlCache.get(id)
  if (cached) return cached

  const sprite = SPRITES[id]
  const canvas = document.createElement('canvas')
  canvas.width = SPRITE_SIZE
  canvas.height = SPRITE_SIZE

  const ctx = canvas.getContext('2d')
  if (sprite && ctx) drawSprite(ctx, sprite, SPRITE_SIZE / 2, SPRITE_SIZE / 2, 1)

  const url = canvas.toDataURL()
  dataUrlCache.set(id, url)
  return url
}
