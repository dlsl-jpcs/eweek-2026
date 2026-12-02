import { useEffect, useState } from 'react'
import { getLeaderboard } from '../api/endpoints/leaderboard'
import type { Leaderboard } from '../api/types'
import { formatScore } from '../utils/format'
import { Spinner } from '../components/ui/Spinner'

const MEDALS = ['🥇', '🥈', '🥉']

export function PublicLeaderboard() {
  const [board, setBoard] = useState<Leaderboard | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const next = await getLeaderboard(15)
        setBoard(next)
        setLoadFailed(false)
      } catch (error: unknown) {
        // Keep showing the last good board; the next poll retries.
        console.error('Leaderboard refresh failed', error)
        setLoadFailed(true)
      }
    }

    // Load immediately, then poll every 5 seconds
    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  if (!board) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_50%_0%,var(--color-forest-700),var(--color-forest-950)_80%)]">
        {loadFailed ? (
          <p className="max-w-[32ch] text-center font-display text-sm uppercase leading-loose tracking-widest text-mist">
            Could not reach the leaderboard. Retrying every 5 seconds.
          </p>
        ) : (
          <Spinner label="Loading Leaderboard..." />
        )}
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full flex-col items-center overflow-hidden bg-[radial-gradient(circle_at_50%_0%,var(--color-forest-700),var(--color-forest-950)_80%)] p-4 md:p-8">
      <header className="mb-4 flex flex-col items-center shrink-0">
        <img 
          src="/images/logo/eweekgamelogo.png" 
          alt="Logo" 
          className="mb-2 h-20 w-20 md:h-24 md:w-24 drop-shadow-2xl"
        />
        <h1 className="font-display text-4xl md:text-5xl text-royal-500 text-pixel-outline drop-shadow-[0_0_15px_rgba(134,59,255,0.8)]">
          BowLAGA
        </h1>
        <h2 className="mt-2 font-display text-lg md:text-xl text-parchment uppercase tracking-widest text-pixel-shadow">
          Top Hunters
        </h2>
      </header>

      <div className="w-full max-w-5xl flex-1 flex flex-col bg-black/50 p-4 md:p-6 border border-bronze-500/20 shadow-2xl rounded-2xl min-h-0">
        <div className="flex items-center gap-4 px-4 font-display text-sm md:text-base tracking-widest text-mist/70 uppercase border-b-2 border-forest-700 pb-3 shrink-0">
          <span className="w-12 md:w-16">#</span>
          <span className="flex-1">Hunter</span>
          <span className="w-24 md:w-32 text-right">Streak</span>
          <span className="w-32 md:w-48 text-right">Score</span>
        </div>

        <div className="flex-1 overflow-y-auto pt-3">
          <div className="flex flex-col gap-3">
            {board.entries.map((entry) => (
              <div
                key={entry.playerId}
                className="flex items-center gap-4 border-2 border-forest-700 bg-ink-800/80 px-4 py-3 rounded-lg shadow-md shrink-0"
              >
                <span className="w-12 md:w-16 font-display text-xl md:text-3xl text-bronze-300 drop-shadow-md">
                  {MEDALS[entry.rank - 1] ?? entry.rank}
                </span>
                <span className="flex-1 truncate font-display text-lg md:text-2xl text-parchment uppercase drop-shadow-sm">
                  {entry.displayName}
                </span>
                <span className="w-24 md:w-32 text-right font-display text-base md:text-xl text-mist">
                  ×{entry.bestStreak}
                </span>
                <span className="w-32 md:w-48 text-right font-display text-xl md:text-3xl text-parchment drop-shadow-sm">
                  {formatScore(entry.score)}
                </span>
              </div>
            ))}
            
            {board.entries.length === 0 && (
              <p className="text-center font-display text-lg md:text-xl text-mist mt-8 uppercase tracking-widest">
                The grove is quiet...
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
