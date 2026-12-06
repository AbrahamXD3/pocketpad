import { useMemo, type ReactNode } from 'react'
import type { ControllerModel, Skin } from '../shared/catalog'
import type { PadState } from '../shared/protocol'
import { layoutAttr, type Control } from './pad/engine'
import { usePadInput } from './pad/usePadInput'
import { STICK_K, WidgetArt } from './pad/parts'
import { WIDGET_INFO, widgetBox, widgetLabel, type CustomLayout, type Widget } from './layouts'
import { studioPadBackground } from './PhotoPad'

/** Contrôles tactiles d'une disposition personnalisée. */
export function customControls(widgets: Widget[], model: ControllerModel, W: number, H: number): Control[] {
  return widgets.map((wd): Control => {
    const { cx: x, cy: y, w, h } = widgetBox(wd, W, H)
    const info = WIDGET_INFO[wd.type]
    switch (wd.type) {
      case 'ls':
      case 'rs':
        return { kind: 'stick', side: wd.type === 'ls' ? 'L' : 'R', x, y, r: h / 2 / STICK_K, zone: (h / 2) * 1.3 }
      case 'dpad':
        return { kind: 'dpad', x, y, r: (h / 2) * 0.92, zone: (h / 2) * 1.25 }
      case 'a':
      case 'b':
      case 'x':
      case 'y':
        return { kind: 'button', mask: info.mask, x, y, w, h, round: true, face: true }
      case 'lb':
      case 'rb':
        return { kind: 'button', mask: info.mask, x, y, w, h, round: false, shoulder: 'bumper', side: wd.x < 0.5 ? 'L' : 'R', label: widgetLabel(wd.type, model) }
      case 'lt':
      case 'rt':
        return { kind: 'button', trigger: wd.type, x, y, w, h, round: false, shoulder: 'trigger', side: wd.x < 0.5 ? 'L' : 'R', label: widgetLabel(wd.type, model) }
      case 'touchpad':
        return { kind: 'button', mask: info.mask, x, y, w, h, round: false }
      default:
        return { kind: 'button', mask: info.mask, x, y, w, h, round: true }
    }
  })
}

/** Fond commun à la manette personnalisée et à l'éditeur : studio et silhouette discrète de la manette. */
export function CustomBackdrop({ skin }: { skin: Skin }) {
  return (
    <img
      src={skin.photo}
      alt=""
      draggable={false}
      className="pointer-events-none absolute left-1/2 top-1/2 w-[72%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none blur-[2px]"
      style={{ opacity: skin.tone === 'light' ? 0.09 : 0.07 }}
    />
  )
}

interface Props {
  model: ControllerModel
  skin: Skin
  layout: CustomLayout
  onState: (s: PadState) => void
  center?: ReactNode
}

/** Manette jouable selon une disposition créée par l'utilisateur, avec les vraies touches de la manette choisie. */
export function CustomPad({ model, skin, layout, onState, center }: Props) {
  const pad = usePadInput(onState)
  const { w: W, h: H } = pad.size
  const controls = useMemo(() => (W ? customControls(layout.widgets, model, W, H) : []), [layout, model, W, H])
  pad.setControls(controls)
  const attr = useMemo(() => (W ? layoutAttr(controls) : undefined), [controls, W])
  return (
    <div ref={pad.root} data-layout={attr} className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: studioPadBackground(skin) }} {...pad.handlers}>
      {W > 0 && (
        <>
          <CustomBackdrop skin={skin} />
          {layout.widgets.map((w) => (
            <WidgetArt key={w.type} widget={w} W={W} H={H} model={model} skin={skin} vis={pad.vis} />
          ))}
          <div data-ui className="absolute left-1/2 top-[26px] flex -translate-x-1/2 -translate-y-1/2 items-center">
            {center}
          </div>
        </>
      )}
    </div>
  )
}
