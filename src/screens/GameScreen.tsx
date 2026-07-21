import { useCallback, useRef } from 'react'
import type { RunSummary } from '../api/types'
import { useSession } from '../app/useSession'
import { Hud } from '../components/game/Hud'
import { Screen } from '../components/layout/Screen'
import { useGameLoop } from '../game/useGameLoop'

export function GameScreen() {
  const { dispatch } = useSession()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFinished = useCallback(
    (run: RunSummary) => dispatch({ type: 'run/finished', run }),
    [dispatch],
  )

  const { hud, onPointerDown } = useGameLoop(canvasRef, handleFinished)

  return (
    <Screen bare>
      <div className="relative size-full touch-none">
        <Hud hud={hud} />
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          className="absolute inset-0 size-full touch-none"
        />
      </div>
    </Screen>
  )
}
