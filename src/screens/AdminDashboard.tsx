import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useSession } from '../app/useSession'
import { formatScore } from '../utils/format'
import { useEffect, useState } from 'react'
import { supabase } from '../api/supabase'
import { addScore, deleteScore, setQueueStatus, type ManualScore } from '../api/endpoints/admin'
import { AddScoreForm } from '../components/admin/AddScoreForm'
import { SessionsPanel } from '../components/admin/SessionsPanel'
import { Pill } from '../components/ui/Pill'
import { parseEventSessionId } from '../api/endpoints/eventSessions'
import type { EventSessionId } from '../api/types'
import type { StoredScore } from '../api/mock/db'
import type { QueueEntry } from '../api/mock/db'

type DashboardTab = 'leaderboard' | 'queue' | 'sessions'

/** Every score from every board; sessionId tells which one (null is the main board). */
type AdminScore = StoredScore & { sessionId: EventSessionId | null }

interface DashboardData {
  waitingCount: number
  queue?: QueueEntry[]
  scores?: AdminScore[]
}

async function fetchDashboard(tab: DashboardTab): Promise<DashboardData> {
  const { count } = await supabase
    .from('queue')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'waiting')
  const waitingCount = count || 0

  if (tab === 'queue') {
    const { data } = await supabase.from('queue').select('*').order('created_at', { ascending: true })
    return { waitingCount, queue: data ? (data as QueueEntry[]) : undefined }
  }
  // The sessions panel polls its own data.
  if (tab === 'sessions') return { waitingCount }

  const { data } = await supabase
    .from('scores')
    .select('*')
    .order('score', { ascending: false })
    .order('best_streak', { ascending: false })
    .order('created_at', { ascending: true })
  return {
    waitingCount,
    scores: data?.map((s, i) => ({
      playerId: s.player_id,
      displayName: s.display_name,
      score: s.score,
      bestStreak: s.best_streak,
      rank: i + 1,
      createdAt: new Date(s.created_at).getTime(),
      runId: s.run_id,
      sessionId: parseEventSessionId(s.session_id),
    })),
  }
}

export function AdminDashboard() {
  const { state, dispatch } = useSession()
  const { adminPin } = state
  const [scores, setScores] = useState<AdminScore[]>([])
  const [queue, setQueue] = useState<QueueEntry[]>([])
  const [waitingCount, setWaitingCount] = useState(0)
  const [activeTab, setActiveTab] = useState<DashboardTab>('leaderboard')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [addingScore, setAddingScore] = useState(false)
  const actionsLocked = !adminPin || pendingId !== null

  const reload = () => setReloadKey((n) => n + 1)

  // Poll the active tab's data every 1 second so the admin sees live updates
  useEffect(() => {
    let cancelled = false

    const load = () => {
      fetchDashboard(activeTab).then((result) => {
        // A response for a tab the admin already left must not overwrite the current one.
        if (cancelled) return
        setWaitingCount(result.waitingCount)
        if (result.queue) setQueue(result.queue)
        if (result.scores) setScores(result.scores)
      }).catch((error: unknown) => {
        // The next poll retries in a second, so log instead of interrupting the admin.
        console.error('Admin dashboard refresh failed', error)
      })
    }

    load()
    const interval = setInterval(load, 1000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [activeTab, reloadKey])

  const handleLogout = () => {
    dispatch({ type: 'admin/logout' })
  }

  const runAdminAction = async (id: string, action: (pin: string) => Promise<void>) => {
    if (!adminPin || pendingId) return
    setPendingId(id)
    setActionError(null)
    try {
      await action(adminPin)
      reload()
    } catch (error: unknown) {
      setActionError(error instanceof Error ? error.message : 'The change did not save.')
    } finally {
      setPendingId(null)
    }
  }

  const handleAddScore = async (entry: ManualScore) => {
    if (!adminPin) throw new Error('Open the dashboard with the admin PIN to add a score.')
    await addScore(adminPin, entry)
    reload()
  }

  const handleDelete = async (id: string) => {
    await runAdminAction(id, (pin) => deleteScore(pin, id))
    setConfirmDeleteId(null)
  }

  // Sort scores by descending score just for display
  const displayScores = [...scores].sort((a, b) => b.score - a.score)

  return (
    <div className="h-full w-full bg-[radial-gradient(circle_at_50%_0%,var(--color-forest-700),var(--color-forest-950)_80%)] p-4 flex flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 min-h-0">
        {/* Header */}
        <div className="mt-6 flex items-center justify-between">
          <h1 className="font-display text-xl text-bronze-300 tracking-wider">Dashboard</h1>
          <Button variant="secondary" onClick={handleLogout}>Log Out</Button>
        </div>

        {/* Stats */}
        <Card className="flex items-center justify-between p-4 bg-black/40 border border-bronze-500/20">
          <span className="font-display text-[10px] text-mist tracking-widest uppercase">No. of Plays:</span>
          <span className="font-display text-xl text-parchment drop-shadow-sm">{scores.length}</span>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2">
          <Button 
            variant={activeTab === 'leaderboard' ? 'primary' : 'secondary'}
            onClick={() => setActiveTab('leaderboard')}
            className="flex-1 text-[10px]"
          >
            Leaderboard
          </Button>
          <Button 
            variant={activeTab === 'queue' ? 'primary' : 'secondary'}
            onClick={() => setActiveTab('queue')}
            className="flex-1 text-[10px] relative"
          >
            Queue
            {waitingCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blood-500 text-[8px] text-white">
                {waitingCount}
              </span>
            )}
          </Button>
          <Button
            variant={activeTab === 'sessions' ? 'primary' : 'secondary'}
            onClick={() => setActiveTab('sessions')}
            className="flex-1 text-[10px]"
          >
            Sessions
          </Button>
        </div>

        {!adminPin && (
          <p className="font-display text-[9px] leading-relaxed tracking-widest text-bronze-300 uppercase">
            Read only. Open the dashboard with the admin PIN to change anything.
          </p>
        )}
        {actionError && (
          <p role="alert" className="font-display text-[9px] leading-relaxed tracking-widest text-blood-500 uppercase">
            {actionError}
          </p>
        )}

        {/* Content Area */}
        <Card className="flex-1 overflow-y-auto p-4 bg-black/40 border border-bronze-500/20">
          {activeTab === 'sessions' ? (
            <SessionsPanel
              adminPin={adminPin}
              locked={actionsLocked}
              pendingId={pendingId}
              onAction={runAdminAction}
            />
          ) : activeTab === 'leaderboard' ? (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setAddingScore(true)}
                disabled={actionsLocked}
                className="self-start border border-bronze-500/50 px-2 py-1 font-display text-[10px] text-bronze-300 transition-colors hover:text-bronze-100 disabled:opacity-40"
              >
                + ADD SCORE
              </button>
              {displayScores.map((score) => {
                const id = score.runId || score.playerId
                return (
                  <div key={id} className="flex items-center justify-between border-b border-white/10 pb-3 pt-1">
                    <div className="flex flex-col gap-1.5">
                      <span className="flex items-center gap-2">
                        <span className="font-display text-sm text-parchment truncate w-32">{score.displayName}</span>
                        {score.sessionId && <Pill tone="gold">{score.sessionId}</Pill>}
                      </span>
                      <span className="font-display text-[9px] text-bronze-300">
                        Score: {formatScore(score.score)} | Streak: {score.bestStreak}
                      </span>
                    </div>
                    <button 
                      onClick={() => setConfirmDeleteId(id)}
                      disabled={actionsLocked}
                      className="font-display text-[10px] text-blood-500 hover:text-blood-400 transition-colors disabled:opacity-40"
                    >
                      DELETE
                    </button>
                  </div>
                )
              })}
              {displayScores.length === 0 && (
                <p className="text-center font-display text-[10px] text-mist mt-8 uppercase tracking-widest">No records found.</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {queue.filter(q => q.status === 'waiting').map(entry => (
                <div key={entry.id} className="flex items-center justify-between border-b border-white/10 pb-3 pt-1">
                  <span className="font-display text-sm text-parchment truncate w-24">{entry.name}</span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() =>
                        runAdminAction(entry.id, (pin) => setQueueStatus(pin, entry.id, 'rejected'))
                      }
                      disabled={actionsLocked}
                      className="font-display text-[10px] text-blood-500 hover:text-blood-400 transition-colors px-2 py-1 border border-blood-500/50 rounded disabled:opacity-40"
                    >
                      REJECT
                    </button>
                    <button 
                      onClick={() =>
                        runAdminAction(entry.id, (pin) => setQueueStatus(pin, entry.id, 'approved'))
                      }
                      disabled={actionsLocked}
                      className="font-display text-[10px] text-royal-500 hover:text-royal-400 transition-colors px-2 py-1 border border-royal-500/50 bg-royal-500/10 rounded disabled:opacity-40"
                    >
                      ADMIT
                    </button>
                  </div>
                </div>
              ))}
              {queue.filter(q => q.status === 'waiting').length === 0 && (
                <div className="flex h-full items-center justify-center mt-10">
                  <p className="font-display text-[10px] text-mist uppercase tracking-widest text-center leading-loose">Queue is empty</p>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {addingScore && (
        <AddScoreForm onAdd={handleAddScore} onClose={() => setAddingScore(false)} />
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
          <Card className="flex w-full flex-col gap-6 p-6 border-blood-500/50 shadow-2xl">
            <h2 className="font-display text-lg text-blood-500 text-center uppercase tracking-widest">Confirm Deletion</h2>
            <p className="font-display text-[10px] text-mist text-center leading-relaxed">
              Are you sure you want to permanently<br/>delete this record?
            </p>
            <div className="flex gap-4 mt-2">
              <Button 
                variant="secondary" 
                onClick={() => setConfirmDeleteId(null)}
              >
                CANCEL
              </Button>
              <Button 
                variant="danger" 
                loading={pendingId === confirmDeleteId}
                onClick={() => handleDelete(confirmDeleteId)}
              >
                DELETE
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
