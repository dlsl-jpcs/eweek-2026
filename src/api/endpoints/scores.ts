import { supabase } from '../supabase'
import type { SubmitScoreRequest, SubmitScoreResult } from '../types'

export async function submitScore(
  body: SubmitScoreRequest,
): Promise<SubmitScoreResult> {
  const { token, score, bestStreak, runId } = body
  
  const { data: queueData, error: qError } = await supabase
    .from('queue')
    .select('name')
    .eq('id', token)
    .single()
    
  if (qError || !queueData) {
    return { accepted: false, rank: null, reason: 'Session invalid' }
  }

  const { error: insertError } = await supabase
    .from('scores')
    .insert([{
      player_id: token,
      display_name: queueData.name,
      score,
      best_streak: bestStreak,
      run_id: runId
    }])
    
  if (insertError && insertError.code !== '23505') {
    return { accepted: false, rank: null, reason: 'Failed to submit score' }
  }

  const { data: allScores } = await supabase
    .from('scores')
    .select('*')
    .order('score', { ascending: false })
    .order('best_streak', { ascending: false })
    .order('created_at', { ascending: true })

  let rank = null
  if (allScores) {
    const idx = allScores.findIndex(s => s.run_id === runId)
    if (idx >= 0) rank = idx + 1
  }

  return { accepted: true, rank }
}
