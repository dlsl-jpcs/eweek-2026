import { GAME_CONFIG } from '../../game/config'
import type { HudState } from '../../game/useGameLoop'
import { formatSeconds } from '../../utils/format'

function comboColor(combo: number): string {
  if (combo >= 12) return 'text-torch-400'
  if (combo >= 8) return 'text-bronze-300'
  if (combo >= 4) return 'text-parchment'
  return 'text-mist'
}

export function Hud({ hud }: { hud: HudState }) {
  const urgent = hud.remainingMs <= 10_000

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Readout label="Score" value={hud.score.toLocaleString()} />
          <p className="mt-1 font-display text-[7px] tracking-widest text-parchment/70 uppercase text-pixel-shadow">
            {hud.kills} slain
          </p>
        </div>

        <div className="text-center">
          <p
            className={`font-display text-[22px] leading-none text-pixel-outline ${comboColor(hud.combo)}`}
          >
            ×{Math.min(hud.combo + 1, GAME_CONFIG.maxCombo)}
          </p>
          <p className="mt-1 font-display text-[7px] tracking-widest text-parchment/80 uppercase text-pixel-shadow">
            Combo
          </p>
        </div>

        <Readout
          label="Time"
          value={formatSeconds(hud.remainingMs)}
          tone={urgent ? 'urgent' : 'normal'}
          align="right"
        />
      </div>

      <div className="mt-3 h-1.5 w-full border border-ink-900/70 bg-ink-900/50">
        <div
          className={`h-full transition-[width] duration-100 ${urgent ? 'bg-blood-500' : 'bg-bronze-500'}`}
          style={{ width: `${(1 - hud.progress) * 100}%` }}
        />
      </div>
    </div>
  )
}

function Readout({
  label,
  value,
  tone = 'normal',
  align = 'left',
}: {
  label: string
  value: string
  tone?: 'normal' | 'urgent'
  align?: 'left' | 'right'
}) {
  return (
    <div className={align === 'right' ? 'text-right' : 'text-left'}>
      <p className="font-display text-[7px] tracking-widest text-parchment/80 uppercase text-pixel-shadow">
        {label}
      </p>
      <p
        className={`mt-1 font-display text-[15px] leading-none text-pixel-outline ${
          tone === 'urgent' ? 'text-blood-500' : 'text-parchment'
        }`}
      >
        {value}
      </p>
    </div>
  )
}
