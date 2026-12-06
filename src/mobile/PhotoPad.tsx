import { useMemo, type ReactNode } from 'react'
import type { ControllerModel, Skin, Spot } from '../shared/catalog'
import { BTN, type PadState } from '../shared/protocol'
import { alpha, mix } from '../shared/color'
import { layoutAttr, type ButtonControl, type Control, type ImgBox } from './pad/engine'
import { usePadInput } from './pad/usePadInput'
import { Press, Shoulder, Stick } from './pad/parts'

// Manette jouable construite sur la vraie image : chaque zone tactile correspond à un bouton réel.

interface Geometry {
  img: ImgBox
  band: number
  controls: Control[]
}

function geometry(model: ControllerModel, skin: Skin, W: number, H: number): Geometry {
  const s = skin.spots
  const spots = [s.a, s.b, s.x, s.y, s.dpad, s.ls, s.rs, s.back, s.start, s.guide, s.capture].filter(Boolean) as Spot[]
  // Hauteur utile de l'image : jusqu'au bas du contrôle le plus bas
  const maxY = Math.min(1, Math.max(...spots.map((p) => p[1] + p[2] / skin.ratio)) + 0.045)
  const band = Math.round(Math.max(46, Math.min(96, H * 0.17)))
  const avail = H - band - 4
  const w = Math.min(W * 0.98, avail / (skin.ratio * maxY))
  const h = w * skin.ratio
  const left = (W - w) / 2
  const top = band + Math.max(0, (avail - h * maxY) / 2)
  const P = (p: Spot) => ({ x: left + p[0] * w, y: top + p[1] * h, r: p[2] * w })

  const c: Control[] = []
  if (s.ls) {
    const q = P(s.ls)
    c.push({ kind: 'stick', side: 'L', ...q, zone: Math.max(q.r * 2.4, 64) })
  }
  if (s.rs) {
    const q = P(s.rs)
    c.push({ kind: 'stick', side: 'R', ...q, zone: Math.max(q.r * 2.4, 64) })
  }
  {
    const q = P(s.dpad)
    c.push({ kind: 'dpad', ...q, zone: Math.max(q.r * 1.55, 56) })
  }
  {
    const buttons = ([
      [BTN.A, s.a],
      [BTN.B, s.b],
      [BTN.X, s.x],
      [BTN.Y, s.y],
    ] as const).map(([mask, spot]) => ({ mask, ...P(spot) }))
    const cx = buttons.reduce((t, b) => t + b.x, 0) / 4
    const cy = buttons.reduce((t, b) => t + b.y, 0) / 4
    const reach = Math.max(...buttons.map((b) => Math.hypot(b.x - cx, b.y - cy) + b.r))
    c.push({ kind: 'face', x: cx, y: cy, zone: reach * 1.35, buttons })
  }
  const small = (mask: number, spot: Spot | undefined) => {
    if (!spot) return
    const q = P(spot)
    const d = Math.max(q.r * 2, 30)
    c.push({ kind: 'button', mask, x: q.x, y: q.y, w: d, h: d, round: true })
  }
  small(BTN.BACK, s.back)
  small(BTN.START, s.start)
  small(BTN.GUIDE, s.guide)
  small(BTN.TOUCHPAD, s.capture)
  if (s.touchpad) {
    const [x, y, tw, th] = s.touchpad
    c.push({ kind: 'button', mask: BTN.TOUCHPAD, x: left + x * w, y: top + y * h, w: tw * w, h: th * h, round: false })
  }

  // Tranches et gâchettes, dans le bandeau supérieur
  const L = model.labels
  const pad = Math.max(8, W * 0.012)
  const sh = band - pad * 1.6
  const sw = Math.min(W * 0.15, 190)
  const y = pad + sh / 2
  const shoulder = (side: 'L' | 'R', i: number, ctrl: Partial<ButtonControl>) => {
    const x = side === 'L' ? pad + sw / 2 + i * (sw + pad) : W - pad - sw / 2 - i * (sw + pad)
    c.push({ kind: 'button', x, y, w: sw, h: sh, round: false, side, ...ctrl })
  }
  if (model.noTriggers) {
    shoulder('L', 0, { mask: BTN.LB, label: L.lb, shoulder: 'bumper' })
    shoulder('R', 0, { mask: BTN.RB, label: L.rb, shoulder: 'bumper' })
  } else {
    shoulder('L', 0, { trigger: 'lt', label: L.lt, shoulder: 'trigger' })
    if (!model.noLB) shoulder('L', 1, { mask: BTN.LB, label: L.lb, shoulder: 'bumper' })
    shoulder('R', 0, { trigger: 'rt', label: L.rt, shoulder: 'trigger' })
    shoulder('R', 1, { mask: BTN.RB, label: L.rb, shoulder: 'bumper' })
  }
  return { img: { left, top, w, h }, band, controls: c }
}

interface Props {
  model: ControllerModel
  skin: Skin
  onState: (s: PadState) => void
  /** Contenu du centre du bandeau supérieur (menu, état de connexion) */
  center?: ReactNode
}

export function studioPadBackground(skin: Skin) {
  return skin.tone === 'light'
    ? `radial-gradient(90% 85% at 50% 55%, #ffffff 0%, ${skin.studio} 55%, ${mix(skin.studio, '#000000', 0.14)} 100%)`
    : `radial-gradient(90% 85% at 50% 55%, ${mix(skin.studio, skin.accent, 0.12)} 0%, ${skin.studio} 55%, #040405 100%)`
}

export function PhotoPad({ model, skin, onState, center }: Props) {
  const pad = usePadInput(onState)
  const { size, vis } = pad
  const geo = useMemo(() => (size.w ? geometry(model, skin, size.w, size.h) : null), [model, skin, size])
  pad.setControls(geo?.controls ?? [])
  const layout = useMemo(() => (geo ? layoutAttr(geo.controls) : undefined), [geo])
  const light = skin.tone === 'light'

  return (
    <div ref={pad.root} data-layout={layout} className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: studioPadBackground(skin) }} {...pad.handlers}>
      {geo && (
        <>
          <img
            src={skin.photo}
            alt={`${model.name} ${skin.name}`}
            draggable={false}
            className="pointer-events-none absolute max-w-none select-none"
            style={{
              left: geo.img.left,
              top: geo.img.top,
              width: geo.img.w,
              height: geo.img.h,
              filter: light ? 'drop-shadow(0 18px 22px rgba(20,22,30,0.25))' : 'drop-shadow(0 20px 26px rgba(0,0,0,0.55))',
            }}
          />
          {geo.controls.map((c, i) => {
            if (c.kind === 'stick') {
              const vx = c.side === 'L' ? vis.lx : vis.rx
              const vy = c.side === 'L' ? vis.ly : vis.ry
              const clicked = (vis.b & (c.side === 'L' ? BTN.LS : BTN.RS)) !== 0
              return <Stick key={i} c={c} src={skin} accent={skin.accent} img={geo.img} vx={vx} vy={vy} clicked={clicked} />
            }
            if (c.kind === 'dpad') {
              const arms: Array<[number, number, number]> = [
                [BTN.DPAD_UP, 0, -1],
                [BTN.DPAD_DOWN, 0, 1],
                [BTN.DPAD_LEFT, -1, 0],
                [BTN.DPAD_RIGHT, 1, 0],
              ]
              return arms.map(([mask, ax, ay]) =>
                (vis.b & mask) !== 0 ? <Press key={`${i}-${mask}`} x={c.x + ax * c.r * 0.6} y={c.y + ay * c.r * 0.6} r={c.r * 0.42} accent={skin.accent} /> : null,
              )
            }
            if (c.kind === 'face') return c.buttons.map((b) => ((vis.b & b.mask) !== 0 ? <Press key={`${i}-${b.mask}`} x={b.x} y={b.y} r={b.r} accent={skin.accent} /> : null))
            if (c.shoulder) {
              const on = c.trigger ? (c.trigger === 'lt' ? vis.lt : vis.rt) > 0 : c.mask ? (vis.b & c.mask) !== 0 : false
              return <Shoulder key={i} x={c.x} y={c.y} w={c.w} h={c.h} label={c.label} kind={c.shoulder} side={c.side ?? 'L'} on={on} skin={skin} />
            }
            const on = c.mask ? (vis.b & c.mask) !== 0 : false
            if (!on) return null
            if (c.round) return <Press key={i} x={c.x} y={c.y} r={c.w / 2} accent={skin.accent} />
            return (
              <div
                key={i}
                className="pointer-events-none absolute rounded-[14%]"
                style={{ left: c.x - c.w / 2, top: c.y - c.h / 2, width: c.w, height: c.h, background: 'rgba(0,0,0,0.14)', boxShadow: `inset 0 4px 14px rgba(0,0,0,0.45), 0 0 0 2px ${alpha(skin.accent, 0.85)}, 0 0 26px ${alpha(skin.accent, 0.55)}` }}
              />
            )
          })}
          <div data-ui className="absolute left-1/2 flex items-center" style={{ top: geo.band / 2, transform: 'translate(-50%, -50%)' }}>
            {center}
          </div>
        </>
      )}
    </div>
  )
}
