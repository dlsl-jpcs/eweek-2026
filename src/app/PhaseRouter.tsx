import { LoadingScreen } from '../screens/LoadingScreen'
import { AuthScreen } from '../screens/AuthScreen'
import { AdminDashboard } from '../screens/AdminDashboard'
import { ConnectingScreen } from '../screens/ConnectingScreen'
import { MechanicsScreen } from '../screens/MechanicsScreen'
import { CountdownScreen } from '../screens/CountdownScreen'
import { GameScreen } from '../screens/GameScreen'
import { SubmittingScreen } from '../screens/SubmittingScreen'
import { ResultsScreen } from '../screens/ResultsScreen'
import { useSession } from './useSession'

export function PhaseRouter() {
  const { state } = useSession()

  switch (state.phase) {
    case 'loading':
      return <LoadingScreen />
    case 'auth':
      return <AuthScreen />
    case 'admin':
      return <AdminDashboard />
    case 'connecting':
      return <ConnectingScreen />
    case 'briefing':
      return <MechanicsScreen />
    case 'countdown':
      return <CountdownScreen />
    case 'playing':
      return <GameScreen />
    case 'submitting':
      return <SubmittingScreen />
    case 'results':
      return <ResultsScreen />
  }
}
