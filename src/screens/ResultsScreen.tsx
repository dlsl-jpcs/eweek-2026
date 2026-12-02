import { useEffect, useState } from "react";
import { boardLabel } from "../api/endpoints/eventSessions";
import { LEADERBOARD_SIZE, getLeaderboard } from "../api/endpoints/leaderboard";
import type { Leaderboard } from "../api/types";
import { useSession } from "../app/useSession";
import { LeaderboardTable } from "../components/game/LeaderboardTable";
import { Screen } from "../components/layout/Screen";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Meander } from "../components/ui/Meander";
import { Spinner } from "../components/ui/Spinner";
import { StatTile } from "../components/ui/StatTile";
import { formatScore, ordinal } from "../utils/format";
import { messageFor } from "../utils/errors";

const resultsAudio = new Audio("/sounds/results.mp3");
resultsAudio.preload = "auto";
resultsAudio.volume = 0.7;

export function ResultsScreen() {
  const { state, dispatch } = useSession();
  const [board, setBoard] = useState<Leaderboard | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const { run, submission, player } = state;
  const sessionId = player?.sessionId ?? null;

  useEffect(() => {
    let cancelled = false;

    getLeaderboard(LEADERBOARD_SIZE, player?.playerId, sessionId)
      .then((next) => {
        if (!cancelled) {
          setBoard(next);
          void resultsAudio.play().catch(() => {});
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setFailure(messageFor(error));
      });

    return () => {
      cancelled = true;
    };
  }, [player, sessionId, attempt]);

  const shots = run ? run.kills + run.misses + run.friendlyHits : 0;
  const aim = shots === 0 ? 0 : Math.round(((run?.kills ?? 0) / shots) * 100);

  return (
    <Screen scrim>
      <header className="text-center">
        <p className="font-display text-[10px] tracking-widest text-mist uppercase">
          The hunt is over
        </p>
        <p className="mt-3 font-display text-4xl text-bronze-300 text-pixel-outline">
          {formatScore(run?.score ?? 0)}
        </p>
        {submission?.rank && (
          <p className="mt-3 font-display text-[11px] text-parchment">
            {ordinal(submission.rank)} in the grove
          </p>
        )}
        {submission && !submission.accepted && (
          <p className="mt-2 font-display text-[9px] leading-relaxed text-blood-500">
            {submission.reason ?? "Score was not recorded."}
          </p>
        )}
        <Meander className="mt-3 opacity-70" />
      </header>

      <div className="grid grid-cols-2 gap-2">
        <StatTile label="Streak" value={run?.bestStreak ?? 0} accent />
        <StatTile label="Slain" value={run?.kills ?? 0} />
        <StatTile label="Innocents" value={run?.friendlyHits ?? 0} />
        <StatTile label="Aim" value={`${aim}%`} />
      </div>

      <Card>
        <h2 className="mb-3 font-display text-[11px] tracking-wider text-bronze-300 uppercase">
          {boardLabel(sessionId)}
        </h2>

        {board ? (
          <LeaderboardTable board={board} playerId={player?.playerId} />
        ) : failure ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <p className="font-display text-[9px] text-blood-500">{failure}</p>
            <Button
              variant="ghost"
              onClick={() => {
                setFailure(null);
                setAttempt((n) => n + 1);
              }}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="py-4">
            <Spinner label="Reading the tablets" />
          </div>
        )}
      </Card>

      <Button
        variant="play"
        onClick={() => dispatch({ type: "session/reset" })}
      >
        Done
      </Button>
    </Screen>
  );
}
