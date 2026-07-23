import type { Leaderboard, LeaderboardEntry } from '../../api/types'
import { formatScore } from '../../utils/format'

const MEDALS = ['🥇', '🥈', '🥉']

export function LeaderboardTable({
  board,
  playerId,
}: {
  board: Leaderboard
  playerId?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 px-2 font-display text-[7px] tracking-widest text-mist/70 uppercase">
        <span className="w-6">#</span>
        <span className="flex-1">Hunter</span>
        <span className="w-10 text-right">Streak</span>
        <span className="w-16 text-right">Score</span>
      </div>

      {board.entries.map((entry) => (
        <Row key={entry.playerId} entry={entry} mine={entry.playerId === playerId} />
      ))}

      {board.me && (
        <>
          <p className="py-1 text-center font-display text-[9px] text-mist/60">···</p>
          <Row entry={board.me} mine />
        </>
      )}
    </div>
  )
}

function Row({ entry, mine }: { entry: LeaderboardEntry; mine: boolean }) {
  return (
    <div
      className={`flex items-center gap-2 border-2 px-2 py-2.5 ${
        mine
          ? 'border-bronze-500 bg-bronze-500/15'
          : 'border-forest-700 bg-ink-800/70'
      }`}
    >
      <span className="w-6 font-display text-[11px] text-bronze-300">
        {MEDALS[entry.rank - 1] ?? entry.rank}
      </span>
      <span className="flex-1 truncate font-display text-[9px] text-parchment">
        {entry.displayName}
        {mine && <span className="ml-2 font-display text-[8px] text-bronze-300">you</span>}
      </span>
      <span className="w-10 text-right font-display text-[9px] text-mist">×{entry.bestStreak}</span>
      <span className="w-16 text-right font-display text-[11px] text-parchment">
        {formatScore(entry.score)}
      </span>
    </div>
  )
}
