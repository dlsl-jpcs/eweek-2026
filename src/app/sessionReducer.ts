import type { GamePhase } from './phases'
import { canTransition } from './phases'
import type {
  CreateSessionRequest,
  PlayerSession,
  RunSummary,
  SubmitScoreResult,
} from '../api/types'

export interface SessionState {
  phase: GamePhase
  /** Credentials held only for the duration of the handshake. */
  credentials: CreateSessionRequest | null
  player: PlayerSession | null
  /** Surfaced on the auth screen after a rejected or failed handshake. */
  error: string | null
  run: RunSummary | null
  submission: SubmitScoreResult | null
  /** Held in memory after the server accepts it; every admin write sends it again. */
  adminPin: string | null
}

export type SessionAction =
  | { type: 'loading/done' }
  | ({ type: 'auth/submit' } & CreateSessionRequest)
  | { type: 'auth/granted'; player: PlayerSession }
  | { type: 'auth/rejected'; reason: string }
  | { type: 'briefing/start' }
  | { type: 'countdown/done' }
  | { type: 'run/finished'; run: RunSummary }
  | { type: 'submit/resolved'; result: SubmitScoreResult }
  | { type: 'submit/retry' }
  | { type: 'session/replay' }
  | { type: 'session/reset' }
  /** The PIN modal can open over any phase (including on first load), so this skips the guard. */
  | { type: 'admin/unlocked'; pin: string }
  | { type: 'admin/logout' }
  /** Dev-panel escape hatches; skip the transition guard by design. */
  | { type: 'dev/setPhase'; phase: GamePhase }
  | { type: 'dev/signIn'; player: PlayerSession }

export const initialSessionState: SessionState = {
  phase: 'loading',
  credentials: null,
  player: null,
  error: null,
  run: null,
  submission: null,
  adminPin: null,
}

/** Applies a phase change only when the flow allows it, so stray events can't strand a screen. */
function advance(state: SessionState, phase: GamePhase): SessionState {
  return canTransition(state.phase, phase) ? { ...state, phase } : state
}

export function sessionReducer(
  state: SessionState,
  action: SessionAction,
): SessionState {
  switch (action.type) {
    case 'loading/done':
      return advance(state, 'auth')

    case 'auth/submit':
      return advance(
        { ...state, error: null, credentials: { name: action.name } },
        'connecting',
      )

    case 'auth/granted':
      return advance({ ...state, player: action.player, credentials: null }, 'briefing')

    case 'auth/rejected':
      return advance({ ...state, player: null, error: action.reason }, 'auth')

    case 'briefing/start':
      return advance({ ...state, run: null, submission: null }, 'countdown')

    case 'countdown/done':
      return advance(state, 'playing')

    case 'run/finished':
      return advance({ ...state, run: action.run }, 'submitting')

    case 'submit/resolved':
      return advance({ ...state, submission: action.result }, 'results')

    case 'submit/retry':
      return { ...state, submission: null }

    case 'session/replay':
      return advance({ ...state, run: null, submission: null }, 'briefing')

    case 'session/reset':
      return initialSessionState

    case 'admin/unlocked':
      return { ...state, adminPin: action.pin, phase: 'admin' }

    case 'admin/logout':
      return advance({ ...state, adminPin: null }, 'auth')

    case 'dev/setPhase':
      return { ...state, phase: action.phase }

    case 'dev/signIn':
      return {
        ...state,
        player: action.player,
        credentials: null,
        error: null,
        phase: 'briefing',
      }
  }
}
