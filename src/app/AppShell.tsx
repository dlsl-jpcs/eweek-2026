import { DevPanel } from '../components/dev/DevPanel'
import { useDevAutoSignIn } from '../components/dev/useDevAutoSignIn'
import { ErrorBoundary } from '../components/layout/ErrorBoundary'
import { PhoneFrame } from '../components/layout/PhoneFrame'
import { PhaseRouter } from './PhaseRouter'
import { useSession } from './useSession'
import { AdminPinModal } from '../components/layout/AdminPinModal'

export function AppShell() {
  const { dispatch } = useSession()
  useDevAutoSignIn()

  return (
    <>
      <PhoneFrame>
        <ErrorBoundary onReset={() => dispatch({ type: 'session/reset' })}>
          <PhaseRouter />
        </ErrorBoundary>
      </PhoneFrame>
      <DevPanel />
      <AdminPinModal />
    </>
  )
}
