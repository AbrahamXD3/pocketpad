import { BTN, neutralState, type PadState } from '../../shared/protocol'

// Moteur tactile commun aux manettes (photo d'origine et dispositions personnalisées) :
// chaque doigt est attribué au contrôle le plus proche, puis l'état de la manette est recalculé.

export type Control =
  | { kind: 'stick'; side: 'L' | 'R'; x: number; y: number; r: number; zone: number }
  | { kind: 'dpad'; x: number; y: number; r: number; zone: number }
  | { kind: 'face'; x: number; y: number; zone: number; buttons: Array<{ mask: number; x: number; y: number; r: number }> }
  | {
      kind: 'button'
      mask?: number
      trigger?: 'lt' | 'rt'
      x: number
      y: number
      w: number
      h: number
      round: boolean
      label?: string
      shoulder?: 'trigger' | 'bumper'
      side?: 'L' | 'R'
      /** Bouton d'action (A, B, X, Y) placé seul */
      face?: boolean
    }

export type ButtonControl = Extract<Control, { kind: 'button' }>
export type StickControl = Extract<Control, { kind: 'stick' }>

/** Position et taille de l'image de la manette dans la zone de jeu (pixels). */
export interface ImgBox {
  left: number
  top: number
  w: number
  h: number
}

export interface Pointer {
  ctrl: number
  x: number
  y: number
  t0: number
  moved: number
}

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v))

export function computeState(controls: Control[], pointers: Map<number, Pointer>, pulses: number): PadState {
  const s = neutralState()
  s.b |= pulses
  for (const p of pointers.values()) {
    const c = controls[p.ctrl]
    if (!c) continue
    if (c.kind === 'stick') {
      // Course du stick : 1,6 fois le rayon du capuchon
      const travel = c.r * 1.6
      let dx = (p.x - c.x) / travel
      let dy = (p.y - c.y) / travel
      const len = Math.hypot(dx, dy)
      if (len > 1) {
        dx /= len
        dy /= len
      }
      if (len < 0.08) dx = dy = 0
      if (c.side === 'L') {
        s.lx = clamp1(dx)
        s.ly = clamp1(-dy)
      } else {
        s.rx = clamp1(dx)
        s.ry = clamp1(-dy)
      }
    } else if (c.kind === 'dpad') {
      const dx = p.x - c.x
      const dy = p.y - c.y
      if (Math.hypot(dx, dy) < c.r * 0.2) continue
      const a = (Math.atan2(dy, dx) * 180) / Math.PI
      if (a > -67.5 && a < 67.5) s.b |= BTN.DPAD_RIGHT
      if (a > 22.5 && a < 157.5) s.b |= BTN.DPAD_DOWN
      if (a > 112.5 || a < -112.5) s.b |= BTN.DPAD_LEFT
      if (a > -157.5 && a < -22.5) s.b |= BTN.DPAD_UP
    } else if (c.kind === 'face') {
      let hit = 0
      let best = Infinity
      let nearest = 0
      for (const b of c.buttons) {
        const d = Math.hypot(p.x - b.x, p.y - b.y)
        if (d <= b.r * 1.45) hit |= b.mask
        if (d < best) {
          best = d
          nearest = b.mask
        }
      }
      s.b |= hit || nearest
    } else {
      if (c.trigger === 'lt') s.lt = 1
      else if (c.trigger === 'rt') s.rt = 1
      else if (c.mask) s.b |= c.mask
    }
  }
  return s
}

/** Contrôle sous le doigt (le plus proche si plusieurs se chevauchent), -1 sinon. */
export function pick(controls: Control[], x: number, y: number) {
  let best = -1
  let score = Infinity
  controls.forEach((c, i) => {
    let sc = Infinity
    if (c.kind === 'button') {
      const m = c.round ? 8 : 4
      const nx = Math.abs(x - c.x) / (c.w / 2 + m)
      const ny = Math.abs(y - c.y) / (c.h / 2 + m)
      if (nx <= 1 && ny <= 1) sc = 0.05 + 0.2 * (c.round ? Math.min(1, Math.hypot(nx, ny)) : Math.max(nx, ny))
    } else {
      const d = Math.hypot(x - c.x, y - c.y) / c.zone
      if (d <= 1) sc = d
    }
    if (sc < score) {
      score = sc
      best = i
    }
  })
  return best
}

/** Positions calculées des contrôles, exposées dans data-layout pour les tests automatisés. */
export function layoutAttr(controls: Control[]) {
  const out: Record<string, number[]> = {}
  for (const c of controls) {
    if (c.kind === 'stick') out[c.side + 'S'] = [c.x, c.y, c.r]
    else if (c.kind === 'dpad') out.DPAD = [c.x, c.y, c.r]
    else if (c.kind === 'face') c.buttons.forEach((b) => (out[`F${b.mask}`] = [b.x, b.y, b.r]))
    else if (c.face && c.mask) out[`F${c.mask}`] = [c.x, c.y, c.w / 2]
    else out[c.trigger ? c.trigger.toUpperCase() : `B${c.mask}`] = [c.x, c.y, c.w, c.h]
  }
  return JSON.stringify(out)
}
