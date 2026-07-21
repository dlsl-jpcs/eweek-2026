import type { ReactNode } from 'react'
import { useSession } from '../../app/useSession'
import { useCoarsePointer } from '../../hooks/useCoarsePointer'
import { ForestScene } from './ForestScene'

/**
 * Locks the app to a portrait phone viewport everywhere. Touch devices run
 * full-bleed; pointer devices get a centered handset resting in a moonlit grove.
 */
/** Gameplay uses a deeper forest with room for targets; menus use the vista. */
const PLAY_PHASES = new Set(['countdown', 'playing', 'submitting'])

export function PhoneFrame({ children }: { children: ReactNode }) {
  const isTouch = useCoarsePointer()
  const { state } = useSession()
  const variant = PLAY_PHASES.has(state.phase) ? 'play' : 'menu'

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-ink-900">
      {!isTouch && <Grove />}

      <div
        className={
          isTouch
            ? 'relative h-[100dvh] w-full overflow-hidden bg-forest-900'
            : 'relative h-[100dvh] max-h-[932px] w-full max-w-[430px] overflow-hidden rounded-frame border-4 border-bronze-700/70 bg-forest-900 shadow-[0_0_0_3px_var(--color-ink-900),0_0_60px_-10px_var(--color-bronze-700),0_40px_80px_-20px_#000]'
        }
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <ForestScene variant={variant} />
        <div className="relative size-full">{children}</div>
      </div>
    </div>
  )
}

/** Moonlit treeline behind the handset on desktop. */
function Grove() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,var(--color-forest-700),var(--color-forest-900)_45%,var(--color-ink-900)_80%)]"
      />

      <svg
        aria-hidden
        role="presentation"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] w-full text-ink-900"
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
      >
        <circle cx="980" cy="52" r="34" className="fill-bronze-100/25" />
        <g className="fill-forest-900/80">
          {TREELINE_FAR.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g fill="currentColor">
          {TREELINE_NEAR.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>

      <p className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 font-display text-[9px] tracking-[0.3em] text-bronze-700">
        BEST PLAYED ON MOBILE
      </p>
    </>
  )
}

/** Simple conifer silhouettes; two depths for a little parallax. */
function conifer(x: number, height: number, width: number): string {
  const base = 300
  return `M${x - width} ${base} L${x} ${base - height} L${x + width} ${base} Z`
}

const TREELINE_FAR = [
  conifer(90, 150, 55),
  conifer(250, 190, 65),
  conifer(430, 140, 50),
  conifer(620, 200, 70),
  conifer(800, 155, 58),
  conifer(1000, 185, 66),
  conifer(1150, 145, 52),
]

const TREELINE_NEAR = [
  conifer(0, 210, 90),
  conifer(170, 240, 100),
  conifer(360, 200, 85),
  conifer(540, 250, 105),
  conifer(730, 205, 88),
  conifer(910, 245, 100),
  conifer(1100, 215, 95),
  conifer(1230, 235, 100),
]
