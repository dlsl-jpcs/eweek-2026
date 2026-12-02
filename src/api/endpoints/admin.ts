import { supabase } from '../supabase'

/**
 * Admin writes go through PIN-checked database functions (supabase/rls.sql);
 * row-level security blocks the anon key from changing rows directly.
 */

/** Raised by the database functions when the PIN does not match. */
const INVALID_PIN_CODE = '28P01'

function failureMessage(code: string | undefined): string {
  return code === INVALID_PIN_CODE
    ? 'The admin PIN was not accepted. Log out and sign in again.'
    : 'The change did not save. Check the connection and try again.'
}

export async function checkAdminPin(pin: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_check_pin', { p_pin: pin })
  if (error) throw new Error('Could not check the PIN. Check the connection and try again.')
  return data === true
}

export async function setQueueStatus(
  pin: string,
  queueId: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_queue_status', {
    p_pin: pin,
    p_id: queueId,
    p_status: status,
  })
  if (error) throw new Error(failureMessage(error.code))
}

/** Deletes one run by `run_id`, or every run of a player by `player_id`. */
export async function deleteScore(pin: string, id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_score', { p_pin: pin, p_id: id })
  if (error) throw new Error(failureMessage(error.code))
}
