import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  tone?: 'default' | 'hostile' | 'friendly'
  className?: string
}

const TONES = {
  default: 'border-forest-700 bg-forest-800/70',
  hostile: 'border-blood-600 bg-blood-600/10',
  friendly: 'border-forest-400 bg-forest-500/10',
} as const

export function Card({ children, tone = 'default', className = '' }: CardProps) {
  return (
    <div className={`border-2 p-4 ${TONES[tone]} ${className}`}>{children}</div>
  )
}
