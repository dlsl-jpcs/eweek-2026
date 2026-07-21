import type { ReactNode } from 'react'

type Tone = 'neutral' | 'hostile' | 'friendly' | 'gold'

const TONES: Record<Tone, string> = {
  neutral: 'border-forest-600 text-mist',
  hostile: 'border-blood-500 text-blood-500',
  friendly: 'border-forest-300 text-forest-300',
  gold: 'border-bronze-500 text-bronze-300',
}

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: Tone
}) {
  return (
    <span
      className={`inline-block border px-2 py-1 font-display text-[8px] tracking-widest uppercase ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
