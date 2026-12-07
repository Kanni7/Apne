/* If something breaks while drawing the page, show a way back instead of a blank screen. */
import { Component, type ReactNode } from 'react'

export class Crashed extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('[app] crashed:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crashed" role="alert">
        <p className="crashed-h">Something went wrong</p>
        <p className="crashed-s">Reloading usually fixes it. Your family's data is saved.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
        <p className="crashed-e">{this.state.error.message}</p>
      </div>
    )
  }
}
