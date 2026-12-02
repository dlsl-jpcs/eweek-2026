import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSession } from '../../app/useSession'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'

export function AdminPinModal() {
  const [isOpen, setIsOpen] = useState(() => window.location.pathname === '/admin')
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const { dispatch } = useSession()

  useEffect(() => {
    if (window.location.pathname === '/admin') {
      // Clean up the URL visually so they are on the standard path
      window.history.replaceState({}, '', '/')
    }

    const handleOpen = () => {
      setIsOpen(true)
      setPin('')
      setError(false)
    }
    window.addEventListener('open-admin-pin', handleOpen)
    return () => window.removeEventListener('open-admin-pin', handleOpen)
  }, [])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const encoder = new TextEncoder()
    const data = encoder.encode(pin)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

    // Compares against the SHA-256 hash of "JpcsEWeek2627@!"
    if (hashHex === 'b8d7b7223b93121d0fdb8afc797bf55a8dda34b0b2510141f74ac0512b50a61d') {
      setIsOpen(false)
      dispatch({ type: 'dev/setPhase', phase: 'admin' })
    } else {
      setError(true)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <Card className="w-full max-w-sm flex flex-col gap-6 p-6 border-bronze-500/50 shadow-2xl">
        <h2 className="font-display text-lg text-bronze-300 tracking-widest uppercase text-center">
          Admin Access
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="password"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value)
              setError(false)
            }}
            placeholder="Enter PIN"
            className={`w-full bg-black/60 border ${error ? 'border-blood-500' : 'border-bronze-500/30'} p-3 font-mono text-center text-white outline-none focus:border-bronze-400`}
          />
          {error && <p className="text-blood-500 text-[10px] font-display text-center uppercase tracking-widest">Access Denied</p>}
          <div className="flex gap-3 mt-2">
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Access
            </Button>
          </div>
        </form>
      </Card>
    </div>,
    document.body
  )
}
