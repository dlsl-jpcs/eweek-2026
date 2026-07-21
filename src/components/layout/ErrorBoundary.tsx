import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  onReset: () => void
}

interface State {
  error: Error | null
}

/** Keeps a crash inside the phone frame instead of blanking the screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BowLAGA crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 bg-ink-900/90 px-6 text-center">
        <p className="font-display text-[12px] tracking-widest text-blood-500 uppercase">
          The grove fell silent
        </p>
        <p className="text-sm text-mist">
          Something broke mid-hunt. Start over to keep playing.
        </p>
        <button
          type="button"
          className="border-2 border-bronze-700 bg-bronze-500 px-5 py-3 font-display text-[11px] text-ink-900 uppercase"
          onClick={() => {
            this.setState({ error: null })
            this.props.onReset()
          }}
        >
          Start Over
        </button>
      </div>
    )
  }
}
