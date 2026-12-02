# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

BowLAGA: a portrait, mobile-first arcade archery game for a JPCS E-Week event. Players tap to shoot
hostile creatures and avoid friendly ones in a 60-second round; scores go to a shared leaderboard.
Vite + React 19 + TypeScript, Tailwind v4, HTML5 Canvas for the game, Supabase for data, deployed on
Vercel. `README.md` is the untouched Vite template and has nothing project-specific.

## Commands

```
npm run dev       # Vite dev server (dev tools enabled automatically)
npm run build     # tsc -b && vite build — this is the type check
npm run lint      # eslint .
npm run preview   # serve the production build
```

There is no test runner, so `npm run lint` and `npm run build` are the checks; both pass clean.

Environment (in `.env`): `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `.env.example` is stale —
the `VITE_USE_MOCK` / `VITE_API_BASE` it lists are no longer read by anything that runs.

## The SRS vs. the code

`BowLAGA_SRS.md` describes the original plan (Next.js API routes, 25 access codes, server-side score
validation, top-3 board). The code diverged; trust the code:

- No backend. The browser talks to Supabase directly with the anon key (`src/api/supabase.ts`), so
  row-level security is the only protection on the tables.
- Access codes were replaced by a **name + admin-approval queue** (see below).
- Leaderboard shows the top 5 (`LEADERBOARD_SIZE` in `src/api/endpoints/leaderboard.ts`).

## Row-level security and admin writes

`supabase/rls.sql` holds the policies and admin functions; it is applied by hand in the Supabase
SQL editor and is the only schema file in the repo. The anon key can read both tables, join the
queue as `waiting`, leave it while still `waiting`, and insert a score only for an approved player
under that player's queue name, within bounds derived from `src/game/config.ts`. The same bounds
appear in `admin_add_score` and in `src/components/admin/AddScoreForm.tsx`; if you change scoring
or round length, update all three.

Every admin write goes through `src/api/endpoints/admin.ts`, which calls the `admin_*` database
functions with the PIN. The PIN is checked server-side against a bcrypt hash in `private.admin_pin`;
after `admin_check_pin` succeeds, `AdminPinModal` stores it in session state (`adminPin`, set by
`admin/unlocked`) so the dashboard can send it with each call. Opening the dashboard without the PIN
(e.g. the dev panel's phase jump) leaves it read-only. Never write to `queue` or `scores` directly
for an admin action: RLS rejects it.

## Architecture

### Entry and routing
`App.tsx` short-circuits `/leaderboard` to `PublicLeaderboard` (a standalone display board with no
session). Everything else is `SessionProvider` → `AppShell` → `PhaseRouter`. Visiting `/admin` opens
the PIN modal and rewrites the URL to `/`. `vercel.json` rewrites all paths to `index.html`.

### Phase state machine (`src/app/`)
The whole player flow is one reducer. `phases.ts` holds the allowed `TRANSITIONS` table and
`sessionReducer.ts` routes every action through `advance()`, which **silently ignores** a transition the
table does not allow. When adding a screen or a new path between screens, update the table or the
dispatch will appear to do nothing. `dev/setPhase` and `dev/signIn` deliberately bypass the guard.
`PhaseRouter.tsx` maps each phase to a screen in `src/screens/`.

### Supabase data flow (`src/api/endpoints/`)
Schema is not in the repo; the code uses two tables:
- `queue` — `id`, `name`, `status` (`waiting` | `approved` | `rejected`), `created_at`.
  `createSession` inserts a row, then polls it every second (up to 300 s) until the admin approves or
  rejects it from `AdminDashboard`. The queue row `id` becomes the player's `token`/`playerId`. On
  abort or tab close it deletes its own row with a `keepalive` fetch.
- `scores` — `player_id`, `display_name`, `score`, `best_streak`, `run_id` (unique; a duplicate
  insert's `23505` is treated as success so retries are idempotent), `created_at`.

Ranking order is `score desc, best_streak desc, created_at asc`, and it is repeated in
`scores.ts`, `leaderboard.ts`, and `AdminDashboard.tsx` — change all three together.
Both boards poll rather than use realtime: the admin dashboard every 1 s, `/leaderboard` every 5 s
(it shows 15 rows).

`src/api/mock/` and `src/api/client.ts` / `config.ts` are leftovers from the pre-Supabase mock API.
Only `mockDevSession` and the `QueueEntry` / `StoredScore` types are still imported.

### Game (`src/game/`)
- `engine.ts` — headless `GameEngine`: no timers, no DOM. Caller drives it with `update(dt)` and
  `shoot(x, y)`, reads `snapshot()`, and drains an event queue (`hit`, `friendlyHit`, `miss`,
  `escape`, `comboBreak`, `end`). Deterministic for a given seed (`rng.ts`).
- `config.ts` — every tunable (duration, points, penalty, combo cap, difficulty ramps). Difficulty
  values are `{start, end}` pairs linearly ramped over round progress.
- `scoring.ts` — pure score-state transitions; `spawner.ts` picks anchors and creatures.
- All gameplay coordinates are in a 1080×2160 virtual space; `renderer.ts` cover-fits it to the
  canvas and converts taps with `toVirtual`. Spawn anchors come from the procedurally painted
  pixel-art scene (`scene.ts` → `anchors.ts`), so moving scene features moves spawn points.
- `useGameLoop.ts` — runs the rAF loop, turns engine events into VFX, pushes HUD state to React only
  every 100 ms, and builds the `RunSummary` on `end`. It also owns all Web Audio at module scope;
  `LoadingScreen` waits on its `audioLoadPromise` before leaving the loading phase.
- Creature art: `creatures.ts` points at PNGs in `public/images/sprites/`; `sprites.ts` holds 16×16
  pixel fallbacks.

Asset paths are case-sensitive on Vercel (`/sounds/BGM.MP3` vs `/sounds/shoot.mp3`); match the file
name exactly.

### Dev tools (`src/components/dev/`)
`devStore.ts` is a module-level store (not React state) so the engine can read it. Enabled in
`npm run dev`, or in production with the `?dev=` query value defined in `devStore.ts`. The panel can
shorten rounds, fix the seed, draw hitboxes, force spawns (via the `devCommands.ts` bridge that
`useGameLoop` registers), auto sign in, and open the admin PIN modal. It cannot write to Supabase.

### Styling
Tailwind v4 with design tokens in `@theme` in `src/index.css` (forest/bronze/torch/blood/royal
palettes, `font-display` = Press Start 2P). Use those tokens rather than raw colours. `PhoneFrame`
locks the app to a portrait phone viewport on every device; the page itself never scrolls.
