import { Component, type ErrorInfo, type ReactNode } from 'react'

// Filet de sécurité commun aux trois applications : une erreur d'affichage (réglage abîmé,
// mise à jour chargée à moitié…) affiche un écran de secours au lieu d'un écran blanc.

const SETTINGS = 'pocketpad.settings.v1'
const KEYS = [SETTINGS, 'pocketpad.tv.v1']

function customLayoutActive() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS) || '{}')
    return !!s && typeof s.layoutId === 'string' && s.layoutId !== 'photo'
  } catch {
    return false
  }
}

function restart() {
  location.hash = ''
  location.reload()
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; confirm: boolean }> {
  state = { error: null as Error | null, confirm: false }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PocketPad : erreur d\'affichage', error, info.componentStack)
  }

  private originalPad = () => {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS) || '{}')
      localStorage.setItem(SETTINGS, JSON.stringify({ ...s, layoutId: 'photo' }))
    } catch {
      localStorage.removeItem(SETTINGS)
    }
    restart()
  }

  private reset = () => {
    if (!this.state.confirm) return this.setState({ confirm: true })
    try {
      KEYS.forEach((k) => localStorage.removeItem(k))
    } catch {
      /* stockage indisponible */
    }
    restart()
  }

  render() {
    const { error, confirm } = this.state
    if (!error) return this.props.children
    const btn = 'rounded-full px-5 py-2.5 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-white/70'
    return (
      <div role="alert" className="flex h-full min-h-screen flex-col items-center justify-center gap-6 bg-[#06070a] px-8 text-center text-white">
        <div className="max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">PocketPad</p>
          <h1 className="mt-2 font-display text-2xl font-bold">Un problème est survenu</h1>
          <p className="mt-2 text-sm text-white/60">L'affichage s'est interrompu. Vos manettes et réglages sont conservés : rechargez pour reprendre.</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button autoFocus onClick={restart} className={`${btn} bg-white text-[#0a0a10] hover:bg-white/90`}>
            Recharger
          </button>
          {customLayoutActive() && (
            <button onClick={this.originalPad} className={`${btn} bg-white/10 hover:bg-white/15`}>
              Revenir à la manette d'origine
            </button>
          )}
          <button onClick={this.reset} className={`${btn} ${confirm ? 'bg-rose-500 text-white hover:bg-rose-400' : 'bg-white/10 text-white/80 hover:bg-white/15'}`}>
            {confirm ? 'Confirmer : tout effacer' : 'Réinitialiser l\'application'}
          </button>
        </div>
        <p className="max-w-md truncate font-mono text-[11px] text-white/30">{error.message}</p>
      </div>
    )
  }
}
