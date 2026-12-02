import { GAME_CONFIG } from "./config";
import { COVER_PALETTE } from "./scene";
import { SPRITES, SPRITE_SIZE, drawSprite } from "./sprites";
import { ALL_CREATURES, creatureById } from "./creatures";
import type { Snapshot, Target } from "./types";

const creatureImageCache = new Map<string, HTMLImageElement | null>();
const arrowImage = new Image();
arrowImage.src = "/images/misc/arrow.png";
arrowImage.decoding = "async";

function preloadCreatureImages(): void {
  for (const creature of ALL_CREATURES) {
    if (!creature.art || creatureImageCache.has(creature.id)) continue;
    const img = new Image();
    img.src = creature.art;
    img.decoding = "async";
    creatureImageCache.set(creature.id, img);
  }
}

function getCreatureImage(creatureId: string): HTMLImageElement | null {
  if (creatureImageCache.has(creatureId)) {
    return creatureImageCache.get(creatureId) ?? null;
  }

  const creature = creatureById(creatureId);
  const art = creature.art;
  if (!art) {
    creatureImageCache.set(creatureId, null);
    return null;
  }

  const img = new Image();
  img.src = art;
  img.decoding = "async";
  creatureImageCache.set(creatureId, img);
  return img;
}

const LABEL_COLORS: Record<Effect["kind"], string> = {
  kill: "#ffd166",
  penalty: "#ff8080",
  spare: "#7cc189",
  miss: "#ffd166",
};

/** Transient visual feedback owned by the loop, not the simulation. */
export interface Effect {
  id: number;
  kind: "kill" | "penalty" | "spare" | "miss";
  x: number;
  y: number;
  bornAtMs: number;
  label?: string;
}

const EFFECT_LIFE_MS = 650;
const ARROW_LIFE_MS = 260;

export interface RenderOptions {
  debugDraw: boolean;
}

/**
 * Draws targets and effects onto a transparent canvas laid over the painted
 * forest, mapping the engine's virtual space onto the canvas.
 */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    preloadCreatureImages();
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    const canvas = this.ctx.canvas;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    this.width = cssWidth;
    this.height = cssHeight;

    // Cover-fit the virtual space, matching how the forest art is scaled.
    this.scale = Math.max(
      cssWidth / GAME_CONFIG.virtualWidth,
      cssHeight / GAME_CONFIG.virtualHeight,
    );
    this.offsetX = (cssWidth - GAME_CONFIG.virtualWidth * this.scale) / 2;
    this.offsetY = (cssHeight - GAME_CONFIG.virtualHeight * this.scale) / 2;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Canvas point → virtual point, for tap handling. */
  toVirtual(clientX: number, clientY: number) {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale,
    };
  }

  draw(snapshot: Snapshot, effects: Effect[], options: RenderOptions): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.width, this.height);

    if (options.debugDraw) this.drawDebug(snapshot);

    for (const target of snapshot.targets)
      this.drawTarget(target, snapshot.elapsedMs);
    for (const shot of snapshot.shots) {
      const age = snapshot.elapsedMs - shot.firedAtMs;
      if (age <= ARROW_LIFE_MS)
        this.drawArrow(shot.x, shot.y, age / ARROW_LIFE_MS);
    }
    for (const effect of effects) this.drawEffect(effect, snapshot.elapsedMs);
  }

  // --- pieces -------------------------------------------------------------

  private drawTarget(target: Target, elapsedMs: number): void {
    const creature = creatureById(target.creatureId);
    const sprite = SPRITES[target.creatureId];
    const creatureImage = creature.art
      ? getCreatureImage(target.creatureId)
      : null;
    if (!sprite && !creatureImage) return;

    const age = elapsedMs - target.spawnedAtMs;
    const { x, y } = this.project(target.x, target.y);

    let reveal = 1;
    let alpha = 1;

    if (target.phase === "emerging") {
      reveal = clamp(age / GAME_CONFIG.emergeMs);
    } else if (target.phase === "retreating") {
      const left = target.lifetimeMs - age;
      reveal = clamp(left / GAME_CONFIG.retreatMs);
    } else if (target.phase === "struck") {
      const since = elapsedMs - (target.struckAtMs ?? elapsedMs);
      alpha = clamp(1 - since / 320);
      reveal = 1 + (1 - alpha) * 0.4;
    }

    const pixel = (GAME_CONFIG.targetRadius * 2 * this.scale) / SPRITE_SIZE;
    const { ctx } = this;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Creatures rise out of their hiding place rather than popping in.
    const slide = (1 - clamp(reveal)) * GAME_CONFIG.targetRadius * this.scale;
    ctx.translate(0, target.cover === "above" ? -slide : slide);

    if (creature.art) {
      if (creatureImage && creatureImage.complete) {
        const imgSize = pixel * SPRITE_SIZE * 1.2;
        ctx.drawImage(
          creatureImage,
          x - imgSize / 2,
          y - imgSize / 2,
          imgSize,
          imgSize,
        );
      } else {
        ctx.fillStyle = creature.tint;
        ctx.beginPath();
        ctx.arc(x, y, pixel * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sprite) {
      drawSprite(ctx, sprite, x, y, pixel * clamp(reveal, 0.7, 1.4));
    }
    ctx.restore();

    // Foliage painted over the creature sells the hiding place.
    if (target.cover === "below") this.drawBush(x, y + pixel * 5, pixel);
    else if (target.cover === "above") this.drawLeaves(x, y - pixel * 6, pixel);
    else this.drawPerch(x, y + pixel * 7, pixel, alpha);
  }

  /** Branch stub under a trunk-perched creature. */
  private drawPerch(
    cx: number,
    cy: number,
    pixel: number,
    alpha: number,
  ): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#472f1c";
    ctx.fillRect(cx - pixel * 5, cy, pixel * 10, pixel * 1.5);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(cx - pixel * 4, cy - pixel, pixel * 8, pixel);
    ctx.restore();
  }

  /** Foreground bush; the creature's legs disappear into it. */
  private drawBush(cx: number, cy: number, pixel: number): void {
    const { ctx } = this;
    const w = pixel * 15;
    const h = pixel * 7;
    const x = cx - w / 2;
    const y = cy - h / 2;

    ctx.fillStyle = COVER_PALETTE.dark;
    ctx.fillRect(x + pixel, y + pixel, w - pixel * 2, h);
    ctx.fillRect(x, y + pixel * 2, w, h - pixel * 2);
    ctx.fillStyle = COVER_PALETTE.base;
    ctx.fillRect(x + pixel * 2, y + pixel, w - pixel * 4, h - pixel * 2);
    ctx.fillStyle = COVER_PALETTE.mid;
    ctx.fillRect(x + pixel * 3, y + pixel * 1.5, w * 0.34, pixel * 1.5);
    ctx.fillStyle = COVER_PALETTE.lit;
    ctx.fillRect(x + pixel * 4, y + pixel * 1.5, pixel * 2, pixel);
  }

  /** Hanging leaves; the creature's head pokes out below them. */
  private drawLeaves(cx: number, cy: number, pixel: number): void {
    const { ctx } = this;
    const w = pixel * 16;
    const x = cx - w / 2;

    ctx.fillStyle = COVER_PALETTE.dark;
    ctx.fillRect(x, cy - pixel * 4, w, pixel * 5);
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(
        x + i * pixel * 3.2,
        cy + pixel,
        pixel * 2.4,
        pixel * (1 + (i % 2)),
      );
    }
    ctx.fillStyle = COVER_PALETTE.base;
    ctx.fillRect(x + pixel, cy - pixel * 3, w - pixel * 2, pixel * 3);
    ctx.fillStyle = COVER_PALETTE.mid;
    ctx.fillRect(x + pixel * 3, cy - pixel * 3, w * 0.3, pixel * 1.5);
  }

  private drawArrow(vx: number, vy: number, t: number): void {
    const { ctx } = this;
    const target = this.project(vx, vy);
    const from = { x: this.width / 2, y: this.height + 40 };
    const eased = clamp(t);
    const x = from.x + (target.x - from.x) * eased;
    const y = from.y + (target.y - from.y) * eased;

    const angle = Math.atan2(target.y - from.y, target.x - from.x);
    const imgSize = 40;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 1 - eased * 0.3;

    if (arrowImage.complete && arrowImage.naturalWidth > 0) {
      ctx.drawImage(arrowImage, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
    } else {
      ctx.fillStyle = "#e8dcc0";
      ctx.fillRect(-imgSize / 2, -2, imgSize, 4);
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(0, -4, 12, 8);
    }

    ctx.restore();
  }

  private drawEffect(effect: Effect, elapsedMs: number): void {
    const { ctx } = this;
    const t = clamp((elapsedMs - effect.bornAtMs) / EFFECT_LIFE_MS);
    if (t >= 1) return;

    const { x, y } = this.project(effect.x, effect.y);
    const rise = t * 46;

    ctx.save();
    ctx.globalAlpha = 1 - t;

    if (effect.kind === "kill") {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 18 + t * 46, 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.kind === "penalty") {
      ctx.strokeStyle = "#ff5d5d";
      ctx.lineWidth = 5;
      const r = 16;
      ctx.beginPath();
      ctx.moveTo(x - r, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.moveTo(x + r, y - r);
      ctx.lineTo(x - r, y + r);
      ctx.stroke();
    } else if (effect.kind === "spare") {
      ctx.strokeStyle = "#7cc189";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 14 + t * 24, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(240,235,215,0.6)";
      ctx.fillRect(x - 3, y - 3, 6, 6);
    }

    if (effect.label) {
      ctx.font = "700 18px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.fillStyle = LABEL_COLORS[effect.kind];
      ctx.strokeText(effect.label, x, y - rise);
      ctx.fillText(effect.label, x, y - rise);
    }

    ctx.restore();
  }

  private drawDebug(snapshot: Snapshot): void {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = "rgba(0,255,255,0.5)";
    ctx.lineWidth = 1;

    for (const target of snapshot.targets) {
      const { x, y } = this.project(target.x, target.y);
      ctx.beginPath();
      ctx.arc(
        x,
        y,
        (GAME_CONFIG.targetRadius + GAME_CONFIG.tapSlop) * this.scale,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  private project(vx: number, vy: number) {
    return {
      x: this.offsetX + vx * this.scale,
      y: this.offsetY + vy * this.scale,
    };
  }
}

/** Label for the floating text on a hit. */
export function effectLabel(points: number): string {
  return `+${points}`;
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}
