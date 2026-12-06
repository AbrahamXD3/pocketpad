import type { CSSProperties, ReactNode } from 'react'
import type { ControllerModel, Skin, Spot } from '../../shared/catalog'
import { BTN, neutralState, type PadState } from '../../shared/protocol'
import { alpha, mix } from '../../shared/color'
import { artSource, widgetBox, widgetLabel, WIDGET_INFO, type Widget } from '../layouts'
import type { ImgBox, StickControl } from './engine'

const SOFT_CIRCLE = 'radial-gradient(circle closest-side, #000 calc(100% - 1.5px), transparent 100%)'

/** Couleurs du plastique des touches dessinées (tranches, boutons centraux) selon l'ambiance de la manette. */
export function plastic(skin: Skin) {
  const light = skin.tone === 'light'
  return {
    light,
    top: light ? '#fbfbfd' : mix(skin.studio, '#ffffff', 0.16),
    bottom: light ? '#c9ccd4' : mix(skin.studio, '#000000', 0.35),
    ink: light ? 'rgba(20,22,30,0.72)' : 'rgba(255,255,255,0.8)',
  }
}

/** Bouton enfoncé : la touche s'enfonce (ombre intérieure) avec un liseré discret de la couleur d'accent. */
export function Press({ x, y, r, accent }: { x: number; y: number; r: number; accent: string }) {
  return (
    <div
      className="pointer-events-none absolute rounded-full"
      style={{
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        background: 'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.34), rgba(0,0,0,0.16) 62%, rgba(0,0,0,0.04) 100%)',
        boxShadow: `inset 0 ${Math.max(2, r * 0.18)}px ${Math.max(5, r * 0.45)}px rgba(0,0,0,0.55), 0 0 0 1.5px ${alpha(accent, 0.8)}, 0 0 ${Math.max(10, r * 0.9)}px ${alpha(accent, 0.45)}`,
      }}
    />
  )
}

/**
 * Stick analogique réaliste : le capuchon est découpé dans l'image au rayon exact et reste toujours affiché
 * (au repos il se confond avec l'image). En mouvement il glisse et s'incline en perspective au-dessus du puits,
 * en laissant voir le dôme et l'ombre portée, comme un vrai stick.
 */
export function Stick({ c, src, accent, img, vx, vy, clicked }: { c: StickControl; src: Skin; accent: string; img: ImgBox; vx: number; vy: number; clicked: boolean }) {
  const r = c.r
  const W = r * 1.06
  const mag = Math.min(1, Math.hypot(vx, vy))
  const travel = r * 0.4
  const ox = vx * travel
  const oy = -vy * travel
  const moving = mag > 0.015 || clicked
  const well = src.well ?? (src.tone === 'light' ? '#5d6067' : '#09090b')
  const tilt = 17
  const capStyle = {
    left: W - r,
    top: W - r,
    width: r * 2,
    height: r * 2,
    transform: `translate(${ox}px, ${oy}px) rotateX(${vy * tilt}deg) rotateY(${vx * tilt}deg) scale(${clicked ? 0.94 : 1})`,
  }
  return (
    <div className="pointer-events-none absolute" style={{ left: c.x - W, top: c.y - W, width: W * 2, height: W * 2, perspective: r * 5 }}>
      {moving && (
        <>
          {/* Puits : l'ouverture de la coque sous le capuchon */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle at 50% 40%, ${mix(well, '#000000', 0.6)} 0%, ${well} 64%, ${mix(well, '#ffffff', 0.1)} 100%)`,
              boxShadow: `inset 0 ${r * 0.16}px ${r * 0.32}px rgba(0,0,0,0.78), inset 0 ${-r * 0.04}px ${r * 0.08}px rgba(255,255,255,0.07)`,
            }}
          />
          {/* Dôme et axe du stick, qui suivent l'inclinaison */}
          <div
            className="absolute rounded-full"
            style={{
              left: W - r * 0.64,
              top: W - r * 0.64,
              width: r * 1.28,
              height: r * 1.28,
              transform: `translate(${ox * 0.42}px, ${oy * 0.42}px)`,
              background: `radial-gradient(circle at ${50 - vx * 16}% ${36 + vy * 16}%, ${mix(well, '#ffffff', 0.3)} 0%, ${well} 52%, ${mix(well, '#000000', 0.65)} 100%)`,
              boxShadow: `0 0 ${r * 0.18}px rgba(0,0,0,0.6)`,
            }}
          />
          {/* Ombre portée du capuchon */}
          <div
            className="absolute rounded-full"
            style={{
              ...capStyle,
              transform: `translate(${ox * 0.8}px, ${oy * 0.8 + r * 0.1}px) scale(${0.96 - mag * 0.04})`,
              background: 'rgba(0,0,0,0.55)',
              filter: `blur(${r * 0.16}px)`,
              opacity: 0.35 + mag * 0.45,
            }}
          />
        </>
      )}
      {/* Capuchon découpé dans l'image, bord adouci */}
      <div
        className="absolute rounded-full"
        style={{
          ...capStyle,
          backgroundImage: `url(${src.photo})`,
          backgroundSize: `${img.w}px ${img.h}px`,
          backgroundPosition: `${-(c.x - r - img.left)}px ${-(c.y - r - img.top)}px`,
          filter: clicked ? 'brightness(0.86)' : undefined,
          WebkitMaskImage: SOFT_CIRCLE,
          maskImage: SOFT_CIRCLE,
        }}
      >
        {/* Reflet qui se déplace avec l'inclinaison */}
        {moving && <div className="absolute inset-0" style={{ background: `radial-gradient(circle at ${36 + vx * 22}% ${30 - vy * 22}%, rgba(255,255,255,${0.06 + mag * 0.12}), transparent 62%)` }} />}
        {clicked && <div className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 ${Math.max(1.5, r * 0.05)}px ${alpha(accent, 0.85)}` }} />}
      </div>
    </div>
  )
}

/** Tranche (bumper) ou gâchette, en plastique de la couleur de la manette. */
export function Shoulder({ x, y, w, h, label, kind, side, on, skin }: { x: number; y: number; w: number; h: number; label?: string; kind: 'trigger' | 'bumper'; side: 'L' | 'R'; on: boolean; skin: Skin }) {
  const P = plastic(skin)
  const radius = kind === 'trigger' ? (side === 'L' ? `${h * 0.9}px ${h * 0.45}px ${h * 0.22}px ${h * 0.22}px` : `${h * 0.45}px ${h * 0.9}px ${h * 0.22}px ${h * 0.22}px`) : `${h * 0.5}px`
  return (
    <div
      className="pointer-events-none absolute flex items-center justify-center font-display font-semibold tracking-wide transition-[transform,filter] duration-75"
      style={{
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        borderRadius: radius,
        background: `linear-gradient(180deg, ${P.top} 0%, ${P.bottom} 100%)`,
        boxShadow: on
          ? `inset 0 3px 10px rgba(0,0,0,0.45), 0 0 0 2px ${alpha(skin.accent, 0.9)}, 0 0 20px ${alpha(skin.accent, 0.7)}`
          : `inset 0 1px 0 rgba(255,255,255,${P.light ? 0.9 : 0.25}), inset 0 -2px 4px rgba(0,0,0,0.25), 0 6px 14px rgba(0,0,0,${P.light ? 0.18 : 0.5})`,
        transform: on ? 'translateY(2px) scale(0.985)' : undefined,
        filter: on ? 'brightness(0.88)' : undefined,
        color: P.ink,
        fontSize: Math.max(11, h * 0.34),
      }}
    >
      {label}
    </div>
  )
}

/** Petit bouton rond dessiné (Options, Home, L3…). */
function SmallButton({ x, y, d, label, on, skin }: { x: number; y: number; d: number; label: string; on: boolean; skin: Skin }) {
  const P = plastic(skin)
  return (
    <>
      <div
        className="pointer-events-none absolute grid place-items-center rounded-full text-center font-display font-semibold leading-none"
        style={{
          left: x - d / 2,
          top: y - d / 2,
          width: d,
          height: d,
          background: `radial-gradient(circle at 50% 30%, ${P.top}, ${P.bottom})`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,${P.light ? 0.9 : 0.25}), inset 0 -2px 4px rgba(0,0,0,0.25), 0 5px 12px rgba(0,0,0,${P.light ? 0.2 : 0.5})`,
          color: P.ink,
          fontSize: Math.max(9, d * (label.length > 5 ? 0.19 : 0.26)),
          padding: d * 0.08,
        }}
      >
        {/* Trop petit pour être lisible (miniatures) : la forme seule suffit */}
        {d >= 22 && label}
      </div>
      {on && <Press x={x} y={y} r={d / 2} accent={skin.accent} />}
    </>
  )
}

/** Découpe ronde d'une touche dans l'image de la manette (vraie touche, vraies couleurs). */
function Crop({ src, spot, k, x, y, d, children, style }: { src: Skin; spot: Spot; k: number; x: number; y: number; d: number; children?: ReactNode; style?: CSSProperties }) {
  const Wp = d / (2 * spot[2] * k)
  const Hp = Wp * src.ratio
  return (
    <div className="pointer-events-none absolute" style={{ left: x - d / 2, top: y - d / 2, width: d, height: d, filter: `drop-shadow(0 ${d * 0.05}px ${d * 0.07}px rgba(0,0,0,0.5))`, ...style }}>
      <div
        className="absolute inset-0 rounded-full"
        style={{
          backgroundImage: `url(${src.photo})`,
          backgroundSize: `${Wp}px ${Hp}px`,
          backgroundPosition: `${d / 2 - spot[0] * Wp}px ${d / 2 - spot[1] * Hp}px`,
          WebkitMaskImage: SOFT_CIRCLE,
          maskImage: SOFT_CIRCLE,
        }}
      />
      {children}
    </div>
  )
}

/** Rapport capuchon / module de stick : le module montre aussi la bague autour du capuchon. */
export const STICK_K = 1.4

const NEUTRAL = neutralState()

/** Une touche d'une disposition personnalisée, dessinée avec l'image de la manette choisie. */
export function WidgetArt({ widget, W, H, model, skin, vis = NEUTRAL }: { widget: Widget; W: number; H: number; model: ControllerModel; skin: Skin; vis?: PadState }) {
  const { cx, cy, w, h } = widgetBox(widget, W, H)
  const t = widget.type
  const info = WIDGET_INFO[t]
  const on = (m?: number) => !!m && (vis.b & m) !== 0
  switch (t) {
    case 'a':
    case 'b':
    case 'x':
    case 'y': {
      const { skin: src, spot } = artSource(skin, t)
      return (
        <>
          <Crop src={src} spot={spot} k={1.1} x={cx} y={cy} d={h} />
          {on(info.mask) && <Press x={cx} y={cy} r={(h / 2) * 0.92} accent={skin.accent} />}
        </>
      )
    }
    case 'dpad': {
      const { skin: src, spot } = artSource(skin, 'dpad')
      const r = (h / 2) * 0.92
      const arms: Array<[number, number, number]> = [
        [BTN.DPAD_UP, 0, -1],
        [BTN.DPAD_DOWN, 0, 1],
        [BTN.DPAD_LEFT, -1, 0],
        [BTN.DPAD_RIGHT, 1, 0],
      ]
      return (
        <>
          <Crop src={src} spot={spot} k={1.05} x={cx} y={cy} d={h} />
          {arms.map(([m, ax, ay]) => (on(m) ? <Press key={m} x={cx + ax * r * 0.6} y={cy + ay * r * 0.6} r={r * 0.4} accent={skin.accent} /> : null))}
        </>
      )
    }
    case 'ls':
    case 'rs': {
      const { skin: src, spot } = artSource(skin, t)
      const Wp = h / (2 * spot[2] * STICK_K)
      const Hp = Wp * src.ratio
      const img = { left: cx - spot[0] * Wp, top: cy - spot[1] * Hp, w: Wp, h: Hp }
      const left = t === 'ls'
      return (
        <>
          <Crop src={src} spot={spot} k={STICK_K} x={cx} y={cy} d={h} />
          <Stick
            c={{ kind: 'stick', side: left ? 'L' : 'R', x: cx, y: cy, r: spot[2] * Wp, zone: 0 }}
            src={src}
            accent={skin.accent}
            img={img}
            vx={left ? vis.lx : vis.rx}
            vy={left ? vis.ly : vis.ry}
            clicked={on(left ? BTN.LS : BTN.RS)}
          />
        </>
      )
    }
    case 'lb':
    case 'rb':
      return <Shoulder x={cx} y={cy} w={w} h={h} label={widgetLabel(t, model)} kind="bumper" side={widget.x < 0.5 ? 'L' : 'R'} on={on(info.mask)} skin={skin} />
    case 'lt':
    case 'rt':
      return <Shoulder x={cx} y={cy} w={w} h={h} label={widgetLabel(t, model)} kind="trigger" side={widget.x < 0.5 ? 'L' : 'R'} on={(t === 'lt' ? vis.lt : vis.rt) > 0} skin={skin} />
    case 'touchpad': {
      const tp = skin.spots.touchpad
      if (tp) {
        const [x, y, tw, th] = tp
        const Wp = Math.max(w / tw, h / (th * skin.ratio))
        const Hp = Wp * skin.ratio
        return (
          <div className="pointer-events-none absolute" style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h, filter: `drop-shadow(0 ${h * 0.05}px ${h * 0.08}px rgba(0,0,0,0.45))` }}>
            <div className="absolute inset-0" style={{ borderRadius: h * 0.22, backgroundImage: `url(${skin.photo})`, backgroundSize: `${Wp}px ${Hp}px`, backgroundPosition: `${w / 2 - x * Wp}px ${h / 2 - y * Hp}px` }} />
            {on(info.mask) && <div className="absolute inset-0" style={{ borderRadius: h * 0.22, background: 'rgba(0,0,0,0.16)', boxShadow: `inset 0 4px 14px rgba(0,0,0,0.45), 0 0 0 2px ${alpha(skin.accent, 0.85)}` }} />}
          </div>
        )
      }
      return <Shoulder x={cx} y={cy} w={w} h={h} label={widgetLabel(t, model)} kind="bumper" side="L" on={on(info.mask)} skin={skin} />
    }
    default:
      return <SmallButton x={cx} y={cy} d={h} label={widgetLabel(t, model, true)} on={on(info.mask)} skin={skin} />
  }
}
