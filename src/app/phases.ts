export const GAME_PHASES = [
  'loading',
  'auth',
  'admin',
  'connecting',
  'briefing',
  'countdown',
  'playing',
  'submitting',
  'results',
] as const

export type GamePhase = (typeof GAME_PHASES)[number]

const TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  loading: ['auth'],
  auth: ['connecting', 'admin'],
  admin: ['auth'],
  connecting: ['briefing', 'auth'],
  briefing: ['countdown', 'auth'],
  countdown: ['playing'],
  playing: ['submitting'],
  submitting: ['results', 'submitting'],
  results: ['briefing', 'auth'],
}

export function canTransition(from: GamePhase, to: GamePhase): boolean {
  return TRANSITIONS[from].includes(to)
}

export const PHASE_LABELS: Record<GamePhase, string> = {
  loading: 'Loading Assets',
  auth: 'Sign In',
  admin: 'Admin Dashboard',
  connecting: 'Validating',
  briefing: 'Mechanics',
  countdown: 'Countdown',
  playing: 'Gameplay',
  submitting: 'Submitting',
  results: 'Results',
}
