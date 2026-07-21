import { AppShell } from './app/AppShell'
import { SessionProvider } from './app/SessionProvider'

export default function App() {
  return (
    <SessionProvider>
      <AppShell />
    </SessionProvider>
  )
}
