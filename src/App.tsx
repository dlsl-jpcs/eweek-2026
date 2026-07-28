import { AppShell } from './app/AppShell'
import { SessionProvider } from './app/SessionProvider'
import { PublicLeaderboard } from './screens/PublicLeaderboard'

export default function App() {
  if (typeof window !== 'undefined' && window.location.pathname === '/leaderboard') {
    return <PublicLeaderboard />
  }

  return (
    <SessionProvider>
      <AppShell />
    </SessionProvider>
  )
}
