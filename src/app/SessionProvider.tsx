import { useMemo, useReducer, type ReactNode } from 'react'
import { SessionContext } from './SessionContext'
import { initialSessionState, sessionReducer } from './sessionReducer'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(sessionReducer, initialSessionState)
  const value = useMemo(() => ({ state, dispatch }), [state])

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}
