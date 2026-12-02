import { useState, type FormEvent } from 'react'
import type { ManualScore } from '../../api/endpoints/admin'
import { boardLabel, parseEventSessionId } from '../../api/endpoints/eventSessions'
import { EVENT_SESSION_IDS, type EventSessionId } from '../../api/types'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextField } from '../ui/TextField'

/** Mirrors the bounds in supabase/rls.sql so most mistakes are caught before a round trip. */
const MAX_SCORE = 250_000
const SCORE_STEP = 50
const MAX_STREAK = 20

function validate(
  name: string,
  score: string,
  streak: string,
  sessionId: EventSessionId | null,
): ManualScore | string {
  const trimmed = name.trim()
  if (trimmed.length < 2 || trimmed.length > 16) return 'Name must be 2–16 characters.'

  const scoreValue = Number(score)
  if (score === '' || !Number.isInteger(scoreValue) || scoreValue < 0 || scoreValue > MAX_SCORE) {
    return `Score must be a whole number from 0 to ${MAX_SCORE.toLocaleString()}.`
  }
  if (scoreValue % SCORE_STEP !== 0) return `Score must be a multiple of ${SCORE_STEP}.`

  const streakValue = Number(streak)
  if (streak === '' || !Number.isInteger(streakValue) || streakValue < 0 || streakValue > MAX_STREAK) {
    return `Streak must be a whole number from 0 to ${MAX_STREAK}.`
  }

  return { name: trimmed, score: scoreValue, bestStreak: streakValue, sessionId }
}

interface AddScoreFormProps {
  onAdd: (entry: ManualScore) => Promise<void>
  onClose: () => void
}

export function AddScoreForm({ onAdd, onClose }: AddScoreFormProps) {
  const [name, setName] = useState('')
  const [score, setScore] = useState('')
  const [streak, setStreak] = useState('')
  const [sessionId, setSessionId] = useState<EventSessionId | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return

    const entry = validate(name, score, streak, sessionId)
    if (typeof entry === 'string') {
      setError(entry)
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onAdd(entry)
      onClose()
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : 'The score did not save.')
      setSaving(false)
    }
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-6">
      <Card className="flex w-full flex-col gap-5 border-bronze-500/50 p-6">
        <h2 className="text-center font-display text-lg tracking-widest text-bronze-300 uppercase">
          Add score
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <TextField
            label="Player name"
            value={name}
            maxLength={16}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="Score"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_SCORE}
            step={SCORE_STEP}
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
          <TextField
            label="Best streak"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_STREAK}
            value={streak}
            onChange={(e) => setStreak(e.target.value)}
          />
          <label className="flex flex-col gap-2">
            <span className="font-display text-[10px] tracking-widest text-bronze-300 uppercase">
              Board
            </span>
            <select
              value={sessionId ?? ''}
              onChange={(e) => setSessionId(parseEventSessionId(e.target.value))}
              className="w-full border-2 border-forest-700 bg-ink-800/85 px-4 py-3.5 text-parchment focus:border-bronze-500 focus:outline-none"
            >
              <option value="">Main leaderboard</option>
              {EVENT_SESSION_IDS.map((id) => (
                <option key={id} value={id}>
                  {boardLabel(id)}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p role="alert" className="text-center font-display text-[10px] leading-relaxed tracking-widest text-blood-500 uppercase">
              {error}
            </p>
          )}
          <div className="mt-2 flex gap-4">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Add score
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
