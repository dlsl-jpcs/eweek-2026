import { useEffect, useState } from 'react'
import { boardLabel, fetchEventSessionStatus, readySession } from '../api/endpoints/eventSessions'
import { getLeaderboard } from '../api/endpoints/leaderboard'
import { EVENT_SESSION_IDS, type EventSessionId, type Leaderboard } from '../api/types'
import { formatScore } from '../utils/format'
import { Spinner } from '../components/ui/Spinner'

const MEDALS = ['🥇', '🥈', '🥉']
const MAIN_BOARD_ROWS = 15
const SESSION_BOARD_ROWS = 10

interface DisplayBoard {
  sessionId: EventSessionId | null
  board: Leaderboard
}

/** The main board normally; the IT and CS boards side by side while an event session is on. */
async function loadBoards(): Promise<DisplayBoard[]> {
  const status = await fetchEventSessionStatus()
  if (readySession(status.sessions) === null) {
    return [{ sessionId: null, board: await getLeaderboard(MAIN_BOARD_ROWS) }]
  }
  return Promise.all(
    EVENT_SESSION_IDS.map(async (sessionId) => ({
      sessionId,
      board: await getLeaderboard(SESSION_BOARD_ROWS, undefined, sessionId),
    })),
  )
}

export function PublicLeaderboard() {
  const [boards, setBoards] = useState<DisplayBoard[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = () => {
      loadBoards()
        .then((next) => {
          if (cancelled) return
          setBoards(next)
          setLoadFailed(false)
        })
        .catch((error: unknown) => {
          if (cancelled) return
          // Keep showing the last good boards; the next poll retries.
          console.error('Leaderboard refresh failed', error)
          setLoadFailed(true)
        })
    }

    // Load immediately, then poll every 5 seconds
    load()
    const interval = setInterval(load, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  if (!boards) {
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

  const sideBySide = boards.length > 1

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

      <div
        className={`grid w-full flex-1 gap-4 min-h-0 ${
          sideBySide ? 'max-w-7xl grid-rows-2 md:grid-cols-2 md:grid-rows-1' : 'max-w-5xl'
        }`}
      >
        {boards.map(({ sessionId, board }) => (
          <BoardPanel
            key={sessionId ?? 'main'}
            title={sideBySide ? boardLabel(sessionId) : null}
            board={board}
            compact={sideBySide}
          />
        ))}
      </div>
    </div>
  )
}

function BoardPanel({
  title,
  board,
  compact,
}: {
  title: string | null
  board: Leaderboard
  compact: boolean
}) {
  // Two boards share the screen, so each gets narrower columns and smaller type.
  const width = compact
    ? { rank: 'w-10', streak: 'w-16', score: 'w-28' }
    : { rank: 'w-12 md:w-16', streak: 'w-24 md:w-32', score: 'w-32 md:w-48' }
  const text = compact
    ? { rank: 'text-xl', name: 'text-base md:text-lg', streak: 'text-sm', score: 'text-lg md:text-xl' }
    : {
        rank: 'text-xl md:text-3xl',
        name: 'text-lg md:text-2xl',
        streak: 'text-base md:text-xl',
        score: 'text-xl md:text-3xl',
      }

  return (
    <section className="flex min-h-0 flex-col bg-black/50 p-4 md:p-6 border border-bronze-500/20 shadow-2xl rounded-2xl">
      {title && (
        <h3 className="mb-3 shrink-0 font-display text-xl md:text-2xl text-bronze-300 uppercase tracking-widest text-pixel-shadow">
          {title}
        </h3>
      )}
      <div className="flex items-center gap-4 px-4 font-display text-sm tracking-widest text-mist/70 uppercase border-b-2 border-forest-700 pb-3 shrink-0">
        <span className={width.rank}>#</span>
        <span className="flex-1">Hunter</span>
        <span className={`${width.streak} text-right`}>Streak</span>
        <span className={`${width.score} text-right`}>Score</span>
      </div>

      <div className="flex-1 overflow-y-auto pt-3">
        <div className="flex flex-col gap-3">
          {board.entries.map((entry) => (
            <div
              key={entry.playerId}
              className="flex items-center gap-4 border-2 border-forest-700 bg-ink-800/80 px-4 py-3 rounded-lg shadow-md shrink-0"
            >
              <span className={`${width.rank} ${text.rank} font-display text-bronze-300 drop-shadow-md`}>
                {MEDALS[entry.rank - 1] ?? entry.rank}
              </span>
              <span className={`${text.name} flex-1 truncate font-display text-parchment uppercase drop-shadow-sm`}>
                {entry.displayName}
              </span>
              <span className={`${width.streak} ${text.streak} text-right font-display text-mist`}>
                ×{entry.bestStreak}
              </span>
              <span className={`${width.score} ${text.score} text-right font-display text-parchment drop-shadow-sm`}>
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
    </section>
  )
}
