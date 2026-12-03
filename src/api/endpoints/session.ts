import { supabase } from '../supabase'
import { ApiError, type CreateSessionRequest, type PlayerSession } from '../types'
import { parseEventSessionId } from './eventSessions'

interface JoinResult {
  id: string
  status: string
  session_id: unknown
}

function isJoinResult(value: unknown): value is JoinResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'status' in value &&
    typeof value.status === 'string' &&
    'session_id' in value
  )
}

export async function createSession(
  req: CreateSessionRequest,
  signal?: AbortSignal
): Promise<PlayerSession> {
  const name = req.name.trim()
  if (name.length < 2 || name.length > 16) {
    throw new Error('Name must be 2–16 characters.')
  }

  // A ready session's PIN goes straight into that session; with none ready, the admission queue.
  const { data: joined, error: joinError } = await supabase.rpc('join_queue', {
    p_name: name,
    p_code: req.sessionPin,
  })
  // 22023: a bad name or session PIN, with a message written for the player.
  if (joinError?.code === '22023') throw new ApiError('invalid_entry', joinError.message)
  if (joinError || !isJoinResult(joined)) throw new Error('Failed to join queue.')
  const id = joined.id

  if (joined.status === 'approved') {
    // Players cannot delete an approved row, so a cancelled join leaves it behind; just stop here.
    if (signal?.aborted) {
      const error = new Error('Aborted')
      error.name = 'AbortError'
      throw error
    }
    return {
      token: id,
      playerId: id,
      displayName: name,
      sessionId: parseEventSessionId(joined.session_id),
    }
  }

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
          sessionId: null,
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
