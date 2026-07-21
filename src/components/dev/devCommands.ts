/**
 * Bridge between the dev panel and whatever engine is currently mounted.
 * GameScreen registers its handlers on mount and clears them on unmount.
 */

export interface DevCommands {
  spawn: (allegiance: 'hostile' | 'friendly') => void
  endRound: () => void
}

let commands: DevCommands | null = null

export function registerDevCommands(next: DevCommands | null) {
  commands = next
}

export function devCommands(): DevCommands | null {
  return commands
}
