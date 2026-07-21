import { useEffect } from 'react'
import { mockDevSession } from '../../api/mock/handlers'
import { useSession } from '../../app/useSession'
import { DEV_ENABLED } from './devStore'
import { useDevSettings } from './useDevSettings'

/**
 * Grants a signed-in session while the dev toggle is on, so the whole
 * authenticated flow can be exercised without burning an access code.
 */
export function useDevAutoSignIn() {
  const { state, dispatch } = useSession()
  const { autoSignIn } = useDevSettings()

  const needsSession = autoSignIn && !state.player && state.phase === 'auth'

  useEffect(() => {
    if (!DEV_ENABLED || !needsSession) return
    dispatch({ type: 'dev/signIn', player: mockDevSession() })
  }, [needsSession, dispatch])
}
