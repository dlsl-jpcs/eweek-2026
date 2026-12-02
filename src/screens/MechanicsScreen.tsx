import { useSession } from '../app/useSession'
import { Screen } from '../components/layout/Screen'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { SessionWaiting } from '../components/game/SessionWaiting'
import { CreatureBadge } from '../components/ui/CreatureBadge'
import { Meander } from '../components/ui/Meander'
import { Pill } from '../components/ui/Pill'
import { GAME_CONFIG } from '../game/config'
import { FRIENDLIES, HOSTILES, type Creature } from '../game/creatures'

const NO_BREAK_SPACE = String.fromCharCode(0xa0)

/** Stops a narrow pill from wrapping in the middle of a phrase like "Hit −250". */
function keepTogether(phrase: string): string {
  return phrase.split(' ').join(NO_BREAK_SPACE)
}

export function MechanicsScreen() {
  const { state, dispatch } = useSession()
  const seconds = GAME_CONFIG.durationMs / 1000

  return (
    <Screen scrim>
      <header className="text-center">
        <p className="font-display text-[10px] tracking-widest text-mist uppercase">
          {state.player ? `Hail, ${state.player.displayName}` : 'Hail, hunter'}
        </p>
        <h1 className="mt-2 font-display text-xl text-bronze-300 text-pixel-shadow">
          The Hunt
        </h1>
        <Meander className="mt-3 opacity-70" />
      </header>

      <Roster
        tone="hostile"
        title="Mythical beasts"
        subtitle={`+${GAME_CONFIG.hostileBasePoints} × combo`}
        creatures={HOSTILES}
      />

      <Roster
        tone="friendly"
        title="Friendly creatures"
        subtitle={[
          `Spare +${GAME_CONFIG.friendlySparePoints} × combo`,
          `Hit −${GAME_CONFIG.friendlyPenalty}`,
        ]
          .map(keepTogether)
          .join(', ')}
        creatures={FRIENDLIES}
      />

      <Card className="border-bronze-700 bg-bronze-500/5">
        <p className="font-display text-[10px] tracking-widest text-bronze-300 uppercase">
          Rites of the grove
        </p>
        <ul className="mt-3 flex flex-col gap-2 font-display text-[9px] leading-relaxed text-mist">
          <li>Tap a creature to loose an arrow. You have {seconds} seconds.</li>
          <li>Each beast felled in a row raises your combo — and your points.</li>
          <li>
            Let an innocent slip away unharmed and earn {GAME_CONFIG.friendlySparePoints} points
            times your combo. Your combo is kept.
          </li>
          <li>
            A miss, an escaped beast, or a slain innocent breaks the combo to
            nothing.
          </li>
          <li>
            The forest quickens as time runs down — beasts come faster and flee
            sooner.
          </li>
        </ul>
      </Card>

      <Card tone="hostile">
        <p className="text-center font-display text-[9px] leading-relaxed text-parchment">
          Beast and innocent wear the same shadow. Look before you loose.
        </p>
      </Card>

      {state.player?.sessionId ? (
        <SessionWaiting sessionId={state.player.sessionId} />
      ) : (
        <Button onClick={() => dispatch({ type: 'briefing/start' })}>
          Begin the Hunt
        </Button>
      )}
    </Screen>
  )
}

function Roster({
  title,
  subtitle,
  creatures,
  tone,
}: {
  title: string
  subtitle: string
  creatures: Creature[]
  tone: 'hostile' | 'friendly'
}) {
  return (
    <Card tone={tone}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-[11px] tracking-wider text-parchment uppercase">
          {title}
        </h2>
        <Pill tone={tone}>{subtitle}</Pill>
      </div>

      <ul className="mt-4 grid grid-cols-4 gap-2">
        {creatures.map((creature) => (
          <li key={creature.id} className="flex flex-col items-center gap-1.5">
            <CreatureBadge creature={creature} />
            <span className="font-display text-[8px] text-mist">{creature.name}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
