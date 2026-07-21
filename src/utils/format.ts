export function formatSeconds(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatScore(score: number): string {
  return score.toLocaleString()
}

export function ordinal(rank: number): string {
  const suffix = ['th', 'st', 'nd', 'rd'][
    rank % 100 > 10 && rank % 100 < 14 ? 0 : Math.min(rank % 10, 4) % 4
  ]
  return `${rank}${suffix}`
}
