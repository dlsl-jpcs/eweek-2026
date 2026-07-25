import { useState } from 'react'
import { createPortal } from 'react-dom'
import { GAME_PHASES, PHASE_LABELS } from '../../app/phases'
import { useSession } from '../../app/useSession'
import { MOCK_CODES, getUsedCodes, resetMockData } from '../../api/mock/db'
import { devCommands } from './devCommands'
import { DEV_ENABLED, resetDevSettings, setDevSettings } from './devStore'
import { useDevSettings } from './useDevSettings'
import { DevButton, DevSection, DevSlider, DevToggle } from './DevControls'

const ERROR_TARGETS = ['none', 'session', 'score', 'leaderboard', 'all'] as const

function nextUnusedCode(): string | undefined {
  const used = new Set(getUsedCodes())
  return MOCK_CODES.find((code) => !used.has(code))
}

/** Floating development console: jump phases, shape API behaviour, debug the canvas. */
export function DevPanel() {
  const [open, setOpen] = useState(false)
  const { state, dispatch } = useSession()
  const dev = useDevSettings()

  if (!DEV_ENABLED) return null

  return createPortal(
    <div className="fixed right-3 bottom-3 z-50 flex flex-col items-end gap-2 font-mono">
      {open && (
        <div className="max-h-[70dvh] w-67 overflow-y-auto overscroll-contain border border-white/15 bg-black/90 text-white shadow-2xl backdrop-blur">
          <DevSection title={`Phase — ${PHASE_LABELS[state.phase]}`}>
            <div className="grid grid-cols-2 gap-1.5">
              {GAME_PHASES.map((phase) => (
                <DevButton
                  key={phase}
                  active={state.phase === phase}
                  onClick={() => dispatch({ type: 'dev/setPhase', phase })}
                >
                  {PHASE_LABELS[phase]}
                </DevButton>
              ))}
            </div>
          </DevSection>

          <DevSection title="Flow">
            <DevToggle
              label="Auto sign-in"
              checked={dev.autoSignIn}
              onChange={(autoSignIn) => setDevSettings({ autoSignIn })}
            />
            <DevToggle
              label="Skip waits"
              checked={dev.skipWaits}
              onChange={(skipWaits) => setDevSettings({ skipWaits })}
            />
            <DevButton onClick={() => dispatch({ type: 'session/reset' })}>
              Reset session
            </DevButton>
          </DevSection>

          <DevSection title="API">
            <DevSlider
              label="Latency"
              value={dev.apiLatencyMs}
              min={0}
              max={4000}
              step={100}
              suffix="ms"
              onChange={(apiLatencyMs) => setDevSettings({ apiLatencyMs })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              {ERROR_TARGETS.map((target) => (
                <DevButton
                  key={target}
                  active={dev.forceApiError === target}
                  onClick={() => setDevSettings({ forceApiError: target })}
                >
                  {target === 'none' ? 'no errors' : `fail ${target}`}
                </DevButton>
              ))}
            </div>
          </DevSection>

          <DevSection title="Mock data">
            <p className="text-[11px] text-white/60">
              Next unused code:{' '}
              <span className="text-bronze-300">{nextUnusedCode() ?? '—'}</span>
            </p>
            <DevButton onClick={resetMockData}>Clear codes + scores</DevButton>
          </DevSection>

          <DevSection title="Admin">
            <DevButton onClick={() => dispatch({ type: 'dev/setPhase', phase: 'admin' })}>
              Open Admin Dashboard
            </DevButton>
          </DevSection>

          <DevSection title="Round">
            <DevSlider
              label="Length"
              value={dev.roundSeconds ?? 60}
              min={5}
              max={60}
              step={5}
              suffix="s"
              onChange={(seconds) =>
                setDevSettings({ roundSeconds: seconds === 60 ? null : seconds })
              }
            />
            <div className="grid grid-cols-2 gap-1.5">
              <DevButton onClick={() => devCommands()?.spawn('hostile')}>
                spawn beast
              </DevButton>
              <DevButton onClick={() => devCommands()?.spawn('friendly')}>
                spawn friend
              </DevButton>
            </div>
            <DevButton onClick={() => devCommands()?.endRound()}>End round</DevButton>
          </DevSection>

          <DevSection title="Canvas">
            <DevToggle
              label="Debug draw"
              checked={dev.debugDraw}
              onChange={(debugDraw) => setDevSettings({ debugDraw })}
            />
            <DevToggle
              label="FPS meter"
              checked={dev.showFps}
              onChange={(showFps) => setDevSettings({ showFps })}
            />
            <DevButton onClick={resetDevSettings}>Reset dev settings</DevButton>
          </DevSection>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle developer panel"
        className="grid size-11 place-items-center rounded-full border border-bronze-500/40 bg-black/80 text-lg text-bronze-300 shadow-lg backdrop-blur"
      >
        {open ? '×' : '⚙'}
      </button>
    </div>,
    document.body,
  )
}
