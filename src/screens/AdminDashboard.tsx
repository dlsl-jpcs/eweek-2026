import { useState } from 'react'
import { Screen } from '../components/layout/Screen'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useSession } from '../app/useSession'
import { getScores, deleteScore, type StoredScore, getQueue, setQueueStatus, type QueueEntry } from '../api/mock/db'
import { formatScore } from '../utils/format'
import { useEffect } from 'react'

export function AdminDashboard() {
  const { dispatch } = useSession()
  const [scores, setScores] = useState<StoredScore[]>(getScores())
  const [queue, setQueue] = useState<QueueEntry[]>(getQueue())
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'queue'>('leaderboard')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Poll the queue every 1 second so the admin sees live updates
  useEffect(() => {
    if (activeTab !== 'queue') return
    const interval = setInterval(() => {
      setQueue(getQueue())
    }, 1000)
    return () => clearInterval(interval)
  }, [activeTab])

  const handleLogout = () => {
    dispatch({ type: 'dev/setPhase', phase: 'auth' })
  }

  // Sort scores by descending score just for display
  const displayScores = [...scores].sort((a, b) => b.score - a.score)

  return (
    <Screen className="bg-[radial-gradient(circle_at_50%_0%,var(--color-forest-700),var(--color-forest-950)_80%)] p-4">
      <div className="flex h-full flex-col gap-4">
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
            className="flex-1 text-[10px]"
          >
            Queue
          </Button>
        </div>

        {/* Content Area */}
        <Card className="flex-1 overflow-y-auto p-4 bg-black/40 border border-bronze-500/20">
          {activeTab === 'leaderboard' ? (
            <div className="flex flex-col gap-3">
              {displayScores.map((score) => {
                const id = score.runId || score.playerId
                return (
                  <div key={id} className="flex items-center justify-between border-b border-white/10 pb-3 pt-1">
                    <div className="flex flex-col gap-1.5">
                      <span className="font-display text-sm text-parchment truncate w-32">{score.displayName}</span>
                      <span className="font-display text-[9px] text-bronze-300">
                        Score: {formatScore(score.score)} | Streak: {score.bestStreak}
                      </span>
                    </div>
                    <button 
                      onClick={() => setConfirmDeleteId(id)}
                      className="font-display text-[10px] text-blood-500 hover:text-blood-400 transition-colors"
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
                      onClick={() => {
                        setQueueStatus(entry.id, 'rejected')
                        setQueue(getQueue())
                      }}
                      className="font-display text-[10px] text-blood-500 hover:text-blood-400 transition-colors px-2 py-1 border border-blood-500/50 rounded"
                    >
                      REJECT
                    </button>
                    <button 
                      onClick={() => {
                        setQueueStatus(entry.id, 'approved')
                        setQueue(getQueue())
                      }}
                      className="font-display text-[10px] text-royal-500 hover:text-royal-400 transition-colors px-2 py-1 border border-royal-500/50 bg-royal-500/10 rounded"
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
                onClick={() => {
                  deleteScore(confirmDeleteId)
                  setScores(getScores())
                  setConfirmDeleteId(null)
                }}
              >
                DELETE
              </Button>
            </div>
          </Card>
        </div>
      )}
    </Screen>
  )
}
