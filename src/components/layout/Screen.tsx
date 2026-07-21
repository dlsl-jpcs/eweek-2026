import type { ReactNode } from 'react'

interface ScreenProps {
  children: ReactNode
  /** Gameplay opts out of padding and scrolling so the canvas can fill the frame. */
  bare?: boolean
  /** Darkens the forest behind dense, text-heavy screens. */
  scrim?: boolean
  className?: string
}

/** Per-phase scaffold: fills the frame, scrolls internally when content overflows. */
export function Screen({
  children,
  bare = false,
  scrim = false,
  className = '',
}: ScreenProps) {
  const outer = bare
    ? 'overflow-hidden'
    : 'overflow-y-auto overscroll-contain'

  const inner = bare
    ? 'h-full w-full'
    : `flex min-h-full w-full flex-col gap-5 px-5 py-7 ${className}`

  return (
    <div className={`relative h-full w-full ${outer}`}>
      {scrim && (
        <div aria-hidden className="absolute inset-0 bg-ink-900/60" />
      )}
      <div className={`relative ${inner}`}>{children}</div>
    </div>
  )
}
