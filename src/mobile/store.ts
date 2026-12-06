import { useSyncExternalStore } from 'react'
import { CONTROLLERS } from '../shared/catalog'
import type { OutputType } from '../shared/protocol'
import { newLayout, type CustomLayout } from './layouts'

export interface Settings {
  modelId: string
  /** Coloris choisi pour chaque modèle */
  skins: Record<string, string>
  playerName: string
  /** Vibration à chaque appui sur une touche */
  vibeTouch: boolean
  vibeTouchLevel: number
  /** Vibrations envoyées par le jeu (moteurs de la manette) */
  vibeGame: boolean
  vibeGameLevel: number
  output: OutputType | 'auto'
  recentHosts: string[]
  lastHost: string
  pin: string
  /** Manettes créées par l'utilisateur (touches placées librement) */
  layouts: CustomLayout[]
  /** « photo » = la manette d'origine, sinon l'identifiant d'une disposition personnalisée */
  layoutId: string
}

const KEY = 'pocketpad.settings.v1'

const defaults: Settings = {
  modelId: CONTROLLERS[0].id,
  skins: Object.fromEntries(CONTROLLERS.map((m) => [m.id, m.skins[0].id])),
  playerName: 'Joueur 1',
  vibeTouch: true,
  vibeTouchLevel: 0.5,
  vibeGame: true,
  vibeGameLevel: 0.85,
  output: 'auto',
  recentHosts: [],
  lastHost: '',
  pin: '',
  layouts: [],
  layoutId: 'photo',
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<Settings> & { haptics?: boolean }
    // Ancien réglage unique « haptics » (versions 1.0.x)
    if (parsed.haptics === false) {
      parsed.vibeTouch ??= false
      parsed.vibeGame ??= false
    }
    delete parsed.haptics
    return { ...defaults, ...parsed, skins: { ...defaults.skins, ...parsed.skins } }
  } catch {
    return defaults
  }
}

/** Lien direct : ?model=xbox&skin=xb-shock (et ?layout=custom pour la disposition personnalisée) */
function fromUrl(s: Settings): Settings {
  try {
    const q = new URLSearchParams(location.search)
    if (q.get('layout') === 'custom') {
      const layouts = s.layouts.length ? s.layouts : [newLayout()]
      s = { ...s, layouts, layoutId: layouts[0].id }
    }
    const model = CONTROLLERS.find((m) => m.id === q.get('model'))
    if (!model) return s
    const skin = model.skins.find((k) => k.id === q.get('skin'))
    return { ...s, modelId: model.id, skins: skin ? { ...s.skins, [model.id]: skin.id } : s.skins }
  } catch {
    return s
  }
}

let state: Settings = fromUrl(load())
const listeners = new Set<() => void>()

export const getSettings = () => state

export function setSettings(patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) {
  const next = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...next }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* stockage indisponible : réglages conservés en mémoire */
  }
  listeners.forEach((l) => l())
}

export function rememberHost(host: string) {
  setSettings((s) => ({ lastHost: host, recentHosts: [host, ...s.recentHosts.filter((h) => h !== host)].slice(0, 5) }))
}

/** Enregistre une disposition (nouvelle ou modifiée) et l'active. */
export function saveLayout(layout: CustomLayout) {
  const l = { ...layout, updated: Date.now() }
  setSettings((s) => ({ layouts: s.layouts.some((x) => x.id === l.id) ? s.layouts.map((x) => (x.id === l.id ? l : x)) : [...s.layouts, l], layoutId: l.id }))
}

export function deleteLayout(id: string) {
  setSettings((s) => ({ layouts: s.layouts.filter((x) => x.id !== id), layoutId: s.layoutId === id ? 'photo' : s.layoutId }))
}

/** Disposition personnalisée active, ou null pour la manette d'origine. */
export const activeLayout = (s: Settings) => s.layouts.find((l) => l.id === s.layoutId) ?? null

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export const useSettings = () => useSyncExternalStore(subscribe, getSettings)
