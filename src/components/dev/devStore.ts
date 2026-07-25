/**
 * Development-only overrides. Lives outside React so the API layer and game
 * engine can read it without a context; components subscribe via useDevStore.
 */

export interface DevSettings {
  /** Extra artificial latency applied to every mock request, in ms. */
  apiLatencyMs: number;
  /** When set, the next mock request of this kind fails. */
  forceApiError: "none" | "session" | "score" | "leaderboard" | "all";
  /** Skip the handshake wait and the 3-2-1 countdown. */
  skipWaits: boolean;
  /** Grant a signed-in session on load, so the whole authed flow is testable. */
  autoSignIn: boolean;
  /** Draw hitboxes, anchor points and the FPS meter over the canvas. */
  debugDraw: boolean;
  showFps: boolean;
  /** Fixed engine seed for reproducible runs; empty means random. */
  seed: string;
  /** Shortens the round so the results screen is quick to reach. */
  roundSeconds: number | null;
}

export const DEV_DEFAULTS: DevSettings = {
  apiLatencyMs: 400,
  forceApiError: "none",
  skipWaits: false,
  autoSignIn: false,
  debugDraw: false,
  showFps: false,
  seed: "",
  roundSeconds: null,
};

/** Dev tooling is compiled out of production unless explicitly requested with ?dev=1. */
export const DEV_ENABLED =
  import.meta.env.DEV ||
  (typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("dev"));

let settings: DevSettings = { ...DEV_DEFAULTS };
const listeners = new Set<() => void>();

export function getDevSettings(): DevSettings {
  return settings;
}

export function setDevSettings(patch: Partial<DevSettings>) {
  settings = { ...settings, ...patch };
  listeners.forEach((fn) => fn());
}

export function resetDevSettings() {
  settings = { ...DEV_DEFAULTS };
  listeners.forEach((fn) => fn());
}

export function subscribeDevSettings(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
