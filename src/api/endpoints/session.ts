import { supabase } from '../supabase'
import type { CreateSessionRequest, PlayerSession, SessionStatus } from '../types'

export async function createSession(
  req: CreateSessionRequest,
  signal?: AbortSignal
): Promise<PlayerSession> {
  const name = req.name.trim()
  if (name.length < 2 || name.length > 16) {
    throw new Error('Name must be 2–16 characters.')
  }

  const { data: queueData, error: queueError } = await supabase
    .from('queue')
    .insert([{ name }])
    .select('id')
    .single()
    
  if (queueError || !queueData) throw new Error('Failed to join queue.')
  const id = queueData.id
  
  let cleanedUp = false
  const cleanup = () => {
    if (cleanedUp) return
    cleanedUp = true
    
    // We use a raw fetch with keepalive: true so the request survives a tab refresh/close
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/queue?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
      },
      keepalive: true
    }).catch(() => {})
  }

  if (signal) {
    signal.addEventListener('abort', cleanup)
    if (signal.aborted) {
      cleanup()
      const error = new Error('Aborted')
      error.name = 'AbortError'
      throw error
    }
  }
  window.addEventListener('beforeunload', cleanup)
  
  try {
    let attempts = 0
    while (attempts < 300) {
      if (signal?.aborted) {
        const error = new Error('Aborted')
        error.name = 'AbortError'
        throw error
      }
      attempts++
      await new Promise(r => setTimeout(r, 1000))
      if (signal?.aborted) {
        const error = new Error('Aborted')
        error.name = 'AbortError'
        throw error
      }
      
      const { data: statusData } = await supabase
        .from('queue')
        .select('status')
        .eq('id', id)
        .single()
        
      if (!statusData) {
        throw new Error('You were removed from the queue.')
      }
      
      if (statusData.status === 'approved') {
        return {
          token: id,
          playerId: id,
          displayName: name,
        }
      }
      
      if (statusData.status === 'rejected') {
        throw new Error('The admin rejected your entry.')
      }
    }

    throw new Error('Queue wait timed out.')
  } finally {
    window.removeEventListener('beforeunload', cleanup)
    if (signal) signal.removeEventListener('abort', cleanup)
  }

  throw new Error('Queue wait timed out.')
}

export async function getSessionStatus(_token: string): Promise<SessionStatus> {
  return { state: 'accepted' }
}
