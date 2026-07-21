import { useEffect, useRef } from 'react'
import { blitScene, createSceneBuffer, type SceneVariant } from '../../game/scene'

/** Full-bleed pixel forest that sits behind every screen. */
export function ForestScene({
  variant = 'menu',
  seed = 'bowlaga',
}: {
  variant?: SceneVariant
  seed?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const buffer = createSceneBuffer(variant, seed)

    const draw = () => {
      const parent = canvas.parentElement
      if (!parent) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const { clientWidth: w, clientHeight: h } = parent
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      blitScene(ctx, buffer, w, h)
    }

    draw()
    const observer = new ResizeObserver(draw)
    if (canvas.parentElement) observer.observe(canvas.parentElement)
    return () => observer.disconnect()
  }, [variant, seed])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pixelated absolute inset-0 size-full"
    />
  )
}
