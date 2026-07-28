import { useState } from 'react'
import { createPortal } from 'react-dom'
import { GAME_PHASES, PHASE_LABELS } from '../../app/phases'
import { useSession } from '../../app/useSession'
import { devCommands } from './devCommands'
import { DEV_ENABLED, resetDevSettings, setDevSettings } from './devStore'
import { useDevSettings } from './useDevSettings'
import { DevButton, DevSection, DevSlider, DevToggle } from './DevControls'
import { supabase } from '../../api/supabase'

const ERROR_TARGETS = ['none', 'session', 'score', 'leaderboard', 'all'] as const

/** Floating development console: jump phases, shape API behaviour, debug the canvas. */
export function DevPanel() {
  const [open, setOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customScore, setCustomScore] = useState(5000)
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

          <DevSection title="Testing">
            <DevButton onClick={async () => {
              const names = ['Apollo', 'Athena', 'Hermes', 'Hades', 'Zeus', 'Ares', 'Poseidon', 'Demeter']
              const newScores = Array.from({ length: 20 }).map(() => ({
                display_name: `${names[Math.floor(Math.random() * names.length)]} ${Math.floor(Math.random() * 99)}`,
                score: Math.floor(Math.random() * 10000),
                best_streak: Math.floor(Math.random() * 20),
                run_id: crypto.randomUUID()
              }))
              await supabase.from('scores').insert(newScores)
            }}>
              + Add 20 Test Scores
            </DevButton>
            <DevButton onClick={async () => {
              const names = ['Aryl', 'Nicko', 'Dane', 'Shane', 'Ewan', 'Hunter']
              const newQueue = Array.from({ length: 10 }).map(() => ({
                name: `${names[Math.floor(Math.random() * names.length)]} ${Math.floor(Math.random() * 99)}`,
                status: 'waiting'
              }))
              await supabase.from('queue').insert(newQueue)
            }}>
              + Add 10 to Queue
            </DevButton>
            <DevButton onClick={async () => {
              await supabase.from('scores').delete().neq('score', -1)
              await supabase.from('queue').delete().neq('status', 'nonexistent')
            }}>
              Clear All Data (Wipe)
            </DevButton>
          </DevSection>

          <DevSection title="Custom Score">
            <input 
              type="text" 
              placeholder="Player Name" 
              value={customName}
              onChange={e => setCustomName(e.target.value)}
              className="w-full bg-ink-900 border border-bronze-500/30 p-1.5 text-[10px] text-parchment mb-1 placeholder:text-mist/50 outline-none focus:border-bronze-500"
            />
            <input 
              type="number" 
              placeholder="Score" 
              value={customScore}
              onChange={e => setCustomScore(Number(e.target.value))}
              className="w-full bg-ink-900 border border-bronze-500/30 p-1.5 text-[10px] text-parchment mb-2 placeholder:text-mist/50 outline-none focus:border-bronze-500"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <DevButton onClick={async () => {
                if (!customName.trim()) return;
                await supabase.from('scores').insert([{
                  display_name: customName,
                  score: customScore,
                  best_streak: 5,
                  run_id: crypto.randomUUID()
                }])
              }}>
                + Add Score
              </DevButton>
              <DevButton onClick={async () => {
                if (!customName.trim()) return;
                await supabase.from('scores').delete().eq('display_name', customName)
              }}>
                - Del by Name
              </DevButton>
            </div>
          </DevSection>

          <DevSection title="Admin">
            <DevButton onClick={() => window.dispatchEvent(new CustomEvent('open-admin-pin'))}>
              Test Admin PIN Login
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
