import { CONTROLLERS, FACE_LABELS, type ControllerModel, type Skin, type Spot } from '../shared/catalog'
import { BTN } from '../shared/protocol'

// Dispositions personnalisées : chaque touche est placée librement sur l'écran.
// Les positions sont en fractions de la largeur / hauteur de l'écran, la taille en fraction de la hauteur :
// une disposition s'adapte donc à tous les téléphones et tablettes, et à toutes les manettes du catalogue.

export type WidgetType = 'ls' | 'rs' | 'dpad' | 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'lt' | 'rt' | 'back' | 'start' | 'guide' | 'touchpad' | 'l3' | 'r3'

export interface Widget {
  type: WidgetType
  /** Centre, en fraction de la largeur */
  x: number
  /** Centre, en fraction de la hauteur */
  y: number
  /** Hauteur, en fraction de la hauteur de l'écran */
  s: number
}

export interface CustomLayout {
  id: string
  name: string
  widgets: Widget[]
  updated: number
}

interface Info {
  /** Largeur / hauteur */
  aspect: number
  min: number
  max: number
  def: number
  group: 'Sticks' | 'Croix' | 'Boutons' | 'Gâchettes' | 'Centre'
  mask?: number
}

export const WIDGET_INFO: Record<WidgetType, Info> = {
  ls: { aspect: 1, min: 0.18, max: 0.62, def: 0.34, group: 'Sticks' },
  rs: { aspect: 1, min: 0.18, max: 0.62, def: 0.3, group: 'Sticks' },
  dpad: { aspect: 1, min: 0.16, max: 0.5, def: 0.27, group: 'Croix' },
  a: { aspect: 1, min: 0.08, max: 0.3, def: 0.155, group: 'Boutons', mask: BTN.A },
  b: { aspect: 1, min: 0.08, max: 0.3, def: 0.155, group: 'Boutons', mask: BTN.B },
  x: { aspect: 1, min: 0.08, max: 0.3, def: 0.155, group: 'Boutons', mask: BTN.X },
  y: { aspect: 1, min: 0.08, max: 0.3, def: 0.155, group: 'Boutons', mask: BTN.Y },
  lb: { aspect: 2.2, min: 0.08, max: 0.24, def: 0.12, group: 'Gâchettes', mask: BTN.LB },
  rb: { aspect: 2.2, min: 0.08, max: 0.24, def: 0.12, group: 'Gâchettes', mask: BTN.RB },
  lt: { aspect: 2.2, min: 0.08, max: 0.24, def: 0.12, group: 'Gâchettes' },
  rt: { aspect: 2.2, min: 0.08, max: 0.24, def: 0.12, group: 'Gâchettes' },
  back: { aspect: 1, min: 0.07, max: 0.2, def: 0.1, group: 'Centre', mask: BTN.BACK },
  start: { aspect: 1, min: 0.07, max: 0.2, def: 0.1, group: 'Centre', mask: BTN.START },
  guide: { aspect: 1, min: 0.07, max: 0.2, def: 0.11, group: 'Centre', mask: BTN.GUIDE },
  touchpad: { aspect: 2, min: 0.1, max: 0.36, def: 0.16, group: 'Centre', mask: BTN.TOUCHPAD },
  l3: { aspect: 1, min: 0.07, max: 0.2, def: 0.1, group: 'Sticks', mask: BTN.LS },
  r3: { aspect: 1, min: 0.07, max: 0.2, def: 0.1, group: 'Sticks', mask: BTN.RS },
}

export const WIDGET_ORDER: WidgetType[] = ['ls', 'rs', 'l3', 'r3', 'dpad', 'a', 'b', 'x', 'y', 'lt', 'lb', 'rb', 'rt', 'back', 'start', 'guide', 'touchpad']

/** Nom d'une touche avec le vocabulaire de la manette choisie. */
/** `short` : libellé gravé sur le bouton lui-même (« LS » plutôt que « LS (clic) »). */
export function widgetLabel(type: WidgetType, model: ControllerModel, short = false) {
  const L = model.labels
  const face = FACE_LABELS[model.glyphs]
  switch (type) {
    case 'ls':
      return 'Stick gauche'
    case 'rs':
      return 'Stick droit'
    case 'l3':
      return model.glyphs === 'xbox' ? (short ? 'LS' : 'LS (clic)') : 'L3'
    case 'r3':
      return model.glyphs === 'xbox' ? (short ? 'RS' : 'RS (clic)') : 'R3'
    case 'dpad':
      return 'Croix'
    case 'a':
      return face[0]
    case 'b':
      return face[1]
    case 'x':
      return face[2]
    case 'y':
      return face[3]
    case 'lb':
      return L.lb || 'LB'
    case 'rb':
      return L.rb || 'RB'
    case 'lt':
      return L.lt || 'LT'
    case 'rt':
      return L.rt || 'RT'
    case 'back':
      return L.back || 'Select'
    case 'start':
      return L.start || 'Start'
    case 'guide':
      return L.guide || 'Home'
    case 'touchpad':
      return model.glyphs === 'ps' ? 'Pavé tactile' : model.glyphs === 'xbox' ? 'Partager' : 'Capture'
  }
}

/** Disposition « Classique » : point de départ de toute nouvelle manette. */
export const DEFAULT_WIDGETS: Widget[] = [
  { type: 'lt', x: 0.075, y: 0.09, s: 0.12 },
  { type: 'lb', x: 0.205, y: 0.09, s: 0.12 },
  { type: 'rb', x: 0.795, y: 0.09, s: 0.12 },
  { type: 'rt', x: 0.925, y: 0.09, s: 0.12 },
  { type: 'ls', x: 0.15, y: 0.6, s: 0.34 },
  { type: 'dpad', x: 0.31, y: 0.83, s: 0.27 },
  { type: 'rs', x: 0.69, y: 0.82, s: 0.3 },
  { type: 'y', x: 0.865, y: 0.36, s: 0.155 },
  { type: 'x', x: 0.79, y: 0.53, s: 0.155 },
  { type: 'b', x: 0.94, y: 0.53, s: 0.155 },
  { type: 'a', x: 0.865, y: 0.7, s: 0.155 },
  { type: 'back', x: 0.42, y: 0.32, s: 0.1 },
  { type: 'guide', x: 0.5, y: 0.45, s: 0.11 },
  { type: 'start', x: 0.58, y: 0.32, s: 0.1 },
]

/** Disposition « Course » : direction au stick gauche, accélérateur et frein en grand en bas de l'écran. */
export const RACING_WIDGETS: Widget[] = [
  { type: 'lb', x: 0.075, y: 0.09, s: 0.12 },
  { type: 'rb', x: 0.925, y: 0.09, s: 0.12 },
  { type: 'ls', x: 0.16, y: 0.6, s: 0.38 },
  { type: 'lt', x: 0.4, y: 0.84, s: 0.2 },
  { type: 'rt', x: 0.84, y: 0.84, s: 0.22 },
  { type: 'dpad', x: 0.62, y: 0.52, s: 0.22 },
  { type: 'y', x: 0.865, y: 0.24, s: 0.13 },
  { type: 'x', x: 0.79, y: 0.4, s: 0.13 },
  { type: 'b', x: 0.94, y: 0.4, s: 0.13 },
  { type: 'a', x: 0.865, y: 0.56, s: 0.14 },
  { type: 'back', x: 0.43, y: 0.32, s: 0.09 },
  { type: 'start', x: 0.53, y: 0.32, s: 0.09 },
]

export const PRESETS: Array<{ id: string; name: string; widgets: Widget[] }> = [
  { id: 'classic', name: 'Classique', widgets: DEFAULT_WIDGETS },
  { id: 'racing', name: 'Course', widgets: RACING_WIDGETS },
  { id: 'empty', name: 'Vide', widgets: [] },
]

export function newLayout(name = 'Ma manette', widgets = DEFAULT_WIDGETS): CustomLayout {
  return { id: `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, widgets: widgets.map((w) => ({ ...w })), updated: Date.now() }
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const finite = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)

/**
 * Relit des dispositions enregistrées sans leur faire confiance (données abîmées, ou créées par une
 * autre version) : touches inconnues ou en double ignorées, positions et tailles ramenées dans les limites.
 */
export function sanitizeLayouts(raw: unknown): CustomLayout[] {
  if (!Array.isArray(raw)) return []
  const out: CustomLayout[] = []
  for (const l of raw.slice(0, 50)) {
    if (!l || typeof l !== 'object') continue
    const { id, name, widgets, updated } = l as Record<string, unknown>
    if (typeof id !== 'string' || !id || id === 'photo' || out.some((o) => o.id === id)) continue
    const seen = new Set<WidgetType>()
    const list: Widget[] = []
    for (const w of Array.isArray(widgets) ? widgets : []) {
      const type = (w as Partial<Widget> | null)?.type as WidgetType | undefined
      if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(WIDGET_INFO, type) || seen.has(type)) continue
      const info = WIDGET_INFO[type]
      seen.add(type)
      list.push({ type, x: clamp(finite(w.x, 0.5), 0, 1), y: clamp(finite(w.y, 0.5), 0, 1), s: clamp(finite(w.s, info.def), info.min, info.max) })
    }
    out.push({ id: id.slice(0, 40), name: typeof name === 'string' && name.trim() ? name.slice(0, 32) : 'Ma manette', widgets: list, updated: finite(updated, 0) })
  }
  return out
}

/** Boîte d'une touche en pixels pour un écran W × H. */
export function widgetBox(w: Widget, W: number, H: number) {
  const h = w.s * H
  const width = h * WIDGET_INFO[w.type].aspect
  return { cx: w.x * W, cy: w.y * H, w: width, h }
}

/** Garde la touche entièrement à l'écran. */
export function clampWidget(w: Widget, W: number, H: number): Widget {
  const info = WIDGET_INFO[w.type]
  const s = Math.max(info.min, Math.min(info.max, w.s))
  const hw = (s * H * info.aspect) / 2 / W
  const hh = s / 2
  return { ...w, s, x: Math.max(hw, Math.min(1 - hw, w.x)), y: Math.max(hh, Math.min(1 - hh, w.y)) }
}

/**
 * Image utilisée pour une touche : celle de la manette choisie, ou à défaut celle d'une manette qui possède
 * cette touche (sticks ajoutés à une Super Nintendo, par exemple).
 */
export function artSource(skin: Skin, type: 'ls' | 'rs' | 'dpad' | 'a' | 'b' | 'x' | 'y'): { skin: Skin; spot: Spot } {
  const own = skin.spots[type]
  if (own) return { skin, spot: own }
  const donor = CONTROLLERS.find((m) => m.id === 'xbox')!.skins.find((s) => s.tone === skin.tone) ?? CONTROLLERS[2].skins[0]
  return { skin: donor, spot: donor.spots[type]! }
}
