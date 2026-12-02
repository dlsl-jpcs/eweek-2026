import { useCallback, useEffect, useRef, useState } from "react";
import { registerDevCommands } from "../components/dev/devCommands";
import { getDevSettings } from "../components/dev/devStore";
import { GAME_CONFIG } from "./config";
import { GameEngine } from "./engine";
import { Renderer, effectLabel, type Effect } from "./renderer";
import type { RunSummary } from "../api/types";
import type { Snapshot } from "./types";

/** HUD refresh rate — far below the render rate to keep React out of the frame budget. */
const HUD_INTERVAL_MS = 100;

export interface GameLoopHandle {
  hud: HudState;
  onPointerDown: (event: React.PointerEvent<HTMLCanvasElement>) => void;
}

export interface HudState {
  score: number;
  combo: number;
  kills: number;
  remainingMs: number;
  progress: number;
}

const INITIAL_HUD: HudState = {
  score: 0,
  combo: 0,
  kills: 0,
  remainingMs: GAME_CONFIG.durationMs,
  progress: 0,
};

function toSummary(
  snapshot: Snapshot,
  durationMs: number,
  runId: string,
): RunSummary {
  return {
    runId,
    score: snapshot.score,
    bestStreak: snapshot.bestStreak,
    kills: snapshot.kills,
    misses: snapshot.misses,
    friendlyHits: snapshot.friendlyHits,
    durationMs,
  };
}

/**
 * Drives the engine from requestAnimationFrame, renders every frame, and
 * publishes a throttled snapshot for the HUD.
 */
const audioCtx =
  typeof window !== "undefined" && "AudioContext" in window
    ? new AudioContext()
    : null;
let enemyHitBuffer: AudioBuffer | null = null;
let friendlyHitBuffer: AudioBuffer | null = null;
let shootBuffer: AudioBuffer | null = null;
let bgmBuffer: AudioBuffer | null = null;
let bgmSourceNode: AudioBufferSourceNode | null = null;

const loadAudioBuffer = async (url: string) => {
  if (!audioCtx) return null;
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  return await audioCtx.decodeAudioData(arrayBuffer);
};

export const audioLoadPromise = audioCtx ? Promise.all([
    loadAudioBuffer("/sounds/enemyHit.mp3").then((b) => { enemyHitBuffer = b; }),
    loadAudioBuffer("/sounds/friendlyHit.MP3").then((b) => { friendlyHitBuffer = b; }),
    loadAudioBuffer("/sounds/shoot.mp3").then((b) => { shootBuffer = b; }),
    loadAudioBuffer("/sounds/BGM.MP3").then((b) => { bgmBuffer = b; }),
  ]).catch(() => {}) : Promise.resolve();

const resumeAudioContext = () => {
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
    const buffer = audioCtx.createBuffer(1, 1, 22050);
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.start();
  }
};

if (typeof window !== "undefined") {
  const unlockAudio = () => {
    resumeAudioContext();
    window.removeEventListener("pointerdown", unlockAudio);
    window.removeEventListener("keydown", unlockAudio);
  };
  window.addEventListener("pointerdown", unlockAudio);
  window.addEventListener("keydown", unlockAudio);
}

const playAudioBuffer = (buffer: AudioBuffer | null, volume = 1.0, offset = 0) => {
  if (!audioCtx || !buffer) return;
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  
  if (volume !== 1.0) {
    const gain = audioCtx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(audioCtx.destination);
  } else {
    source.connect(audioCtx.destination);
  }
  
  // Start playback immediately, but skip the first `offset` seconds
  // to bypass mp3 encoder padding/silence.
  source.start(0, offset);
};

const playBgm = () => {
  if (!audioCtx || !bgmBuffer || bgmSourceNode) return;
  bgmSourceNode = audioCtx.createBufferSource();
  bgmSourceNode.buffer = bgmBuffer;
  bgmSourceNode.loop = true;
  
  const gain = audioCtx.createGain();
  gain.gain.value = 0.4;
  
  bgmSourceNode.connect(gain);
  gain.connect(audioCtx.destination);
  bgmSourceNode.start();
};

const stopBgm = () => {
  if (bgmSourceNode) {
    bgmSourceNode.stop();
    bgmSourceNode.disconnect();
    bgmSourceNode = null;
  }
};

export function useGameLoop(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  onFinished: (summary: RunSummary) => void,
): GameLoopHandle {
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dev = getDevSettings();
    const durationMs = dev.roundSeconds
      ? dev.roundSeconds * 1000
      : GAME_CONFIG.durationMs;

    const runId = crypto.randomUUID();
    const engine = new GameEngine({ seed: dev.seed, durationMs });
    const renderer = new Renderer(ctx);
    engineRef.current = engine;
    rendererRef.current = renderer;

    const effects: Effect[] = [];
    let effectId = 0;
    let frame = 0;
    let last = performance.now();
    let hudAt = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      renderer.resize(
        parent.clientWidth,
        parent.clientHeight,
        Math.min(window.devicePixelRatio || 1, 2),
      );
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const tick = (now: number) => {
      // Clamp dt so a backgrounded tab does not fast-forward the round.
      const dt = Math.min(now - last, 100);
      last = now;

      engine.update(dt);
      const snapshot = engine.snapshot();

      for (const event of engine.drainEvents()) {
        if (event.type === "hit") {
          effects.push({
            id: (effectId += 1),
            kind: "kill",
            x: event.target.x,
            y: event.target.y,
            bornAtMs: snapshot.elapsedMs,
            label: effectLabel(event.points),
          });
        } else if (event.type === "friendlyHit") {
          effects.push({
            id: (effectId += 1),
            kind: "penalty",
            x: event.target.x,
            y: event.target.y,
            bornAtMs: snapshot.elapsedMs,
            label: `−${event.penalty}`,
          });
        } else if (event.type === "spare") {
          effects.push({
            id: (effectId += 1),
            kind: "spare",
            x: event.target.x,
            y: event.target.y,
            bornAtMs: snapshot.elapsedMs,
            label: effectLabel(event.points),
          });
        } else if (event.type === "miss") {
          effects.push({
            id: (effectId += 1),
            kind: "miss",
            x: event.x,
            y: event.y,
            bornAtMs: snapshot.elapsedMs,
          });
        } else if (event.type === "end" && !finishedRef.current) {
          finishedRef.current = true;
          onFinished(toSummary(snapshot, durationMs, runId));
        }
      }

      while (
        effects.length > 0 &&
        snapshot.elapsedMs - effects[0].bornAtMs > 800
      ) {
        effects.shift();
      }

      renderer.draw(snapshot, effects, {
        debugDraw: getDevSettings().debugDraw,
      });

      if (now - hudAt >= HUD_INTERVAL_MS) {
        hudAt = now;
        setHud({
          score: snapshot.score,
          combo: snapshot.combo,
          kills: snapshot.kills,
          remainingMs: snapshot.remainingMs,
          progress: snapshot.progress,
        });
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    playBgm();

    registerDevCommands({
      spawn: (allegiance) => engine.forceSpawn(allegiance),
      endRound: () => engine.stop(),
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      registerDevCommands(null);
      stopBgm();
      engineRef.current = null;
      rendererRef.current = null;
    };
  }, [canvasRef, onFinished]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      playBgm();
      const renderer = rendererRef.current;
      const engine = engineRef.current;
      if (!renderer || !engine) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const point = renderer.toVirtual(
        event.clientX - rect.left,
        event.clientY - rect.top,
      );
      // Skips the first 0.08 seconds (80ms) of the audio to cut out mp3 silence padding
      playAudioBuffer(shootBuffer, 0.7, 0.08);
      const outcome = engine.shoot(point.x, point.y);
      if (outcome === 'hit') playAudioBuffer(enemyHitBuffer, 1.0, 0.08);
      else if (outcome === 'friendlyHit') playAudioBuffer(friendlyHitBuffer, 1.0, 0.08);
    },
    [],
  );

  return { hud, onPointerDown };
}
