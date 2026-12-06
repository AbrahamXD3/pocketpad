import { useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Check, Minus, Plus, Trash2, X } from 'lucide-react'
import type { ControllerModel, Skin } from '../../shared/catalog'
import { alpha } from '../../shared/color'
import { cls } from '../../shared/cls'
import { WidgetArt } from '../pad/parts'
import { CustomBackdrop } from '../CustomPad'
import { studioPadBackground } from '../PhotoPad'
import { touchPulse } from '../haptics'
import { PRESETS, WIDGET_INFO, WIDGET_ORDER, clampWidget, widgetBox, widgetLabel, type CustomLayout, type Widget, type WidgetType } from '../layouts'

interface Props {
  initial: CustomLayout
  model: ControllerModel
  skin: Skin
  onSave: (l: CustomLayout) => void
  onCancel: () => void
}

type Gesture =
  | { kind: 'move'; type: WidgetType; id: number; dx: number; dy: number }
  | { kind: 'resize'; type: WidgetType; id: number; s0: number; d0: number }
  | { kind: 'pinch'; type: WidgetType; s0: number; d0: number }

const SNAP = 0.012

/** Éditeur de disposition : chaque touche se place librement sur l'écran. */
export function LayoutEditor({ initial, model, skin, onSave, onCancel }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [widgets, setWidgets] = useState<Widget[]>(initial.widgets)
  const [name, setName] = useState(initial.name)
  const [sel, setSel] = useState<WidgetType | null>(null)
  const [palette, setPalette] = useState(initial.widgets.length === 0)
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const [dragging, setDragging] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture | null>(null)
  const { w: W, h: H } = size
  const light = skin.tone === 'light'

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  const find = (t: WidgetType) => widgets.find((w) => w.type === t)
  const patch = (t: WidgetType, p: Partial<Widget>) => setWidgets((ws) => ws.map((w) => (w.type === t ? clampWidget({ ...w, ...p }, W, H) : w)))
  const local = (e: RPointerEvent) => {
    const r = root.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const hit = (x: number, y: number) => {
    for (let i = widgets.length - 1; i >= 0; i--) {
      const b = widgetBox(widgets[i], W, H)
      if (Math.abs(x - b.cx) <= b.w / 2 + 6 && Math.abs(y - b.cy) <= b.h / 2 + 6) return widgets[i]
    }
    return null
  }

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ui]')) return
    e.preventDefault()
    const pt = local(e)
    pointers.current.set(e.pointerId, pt)
    root.current?.setPointerCapture(e.pointerId)
    const g = gesture.current
    // Deuxième doigt : pincement pour redimensionner la touche sélectionnée
    if (pointers.current.size === 2 && sel && g) {
      const [a, b] = [...pointers.current.values()]
      gesture.current = { kind: 'pinch', type: sel, s0: find(sel)!.s, d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)) }
      return
    }
    if ((e.target as HTMLElement).closest('[data-handle]') && sel) {
      const w = find(sel)!
      const b = widgetBox(w, W, H)
      gesture.current = { kind: 'resize', type: sel, id: e.pointerId, s0: w.s, d0: Math.max(10, Math.hypot(pt.x - b.cx, pt.y - b.cy)) }
      return
    }
    const w = hit(pt.x, pt.y)
    if (!w) {
      setSel(null)
      gesture.current = null
      return
    }
    const b = widgetBox(w, W, H)
    setSel(w.type)
    gesture.current = { kind: 'move', type: w.type, id: e.pointerId, dx: pt.x - b.cx, dy: pt.y - b.cy }
    setDragging(true)
  }

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    const pt = local(e)
    pointers.current.set(e.pointerId, pt)
    const g = gesture.current
    if (!g) return
    if (g.kind === 'move' && g.id === e.pointerId) {
      let x = (pt.x - g.dx) / W
      let y = (pt.y - g.dy) / H
      // Magnétisme : axe central, puis alignement sur les autres touches, sinon grille fine
      const next: { x?: number; y?: number } = {}
      const others = widgets.filter((w) => w.type !== g.type)
      const nx = [0.5, ...others.map((o) => o.x), ...others.map((o) => 1 - o.x)].find((v) => Math.abs(v - x) < SNAP)
      const ny = others.map((o) => o.y).find((v) => Math.abs(v - y) < SNAP * 1.6)
      if (nx !== undefined) next.x = x = nx
      else x = Math.round(x * 200) / 200
      if (ny !== undefined) next.y = y = ny
      else y = Math.round(y * 200) / 200
      if ((next.x !== undefined && guides.x === undefined) || (next.y !== undefined && guides.y === undefined)) touchPulse()
      setGuides(next)
      patch(g.type, { x, y })
    } else if (g.kind === 'resize' && g.id === e.pointerId) {
      const b = widgetBox(find(g.type)!, W, H)
      patch(g.type, { s: (g.s0 * Math.hypot(pt.x - b.cx, pt.y - b.cy)) / g.d0 })
    } else if (g.kind === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      patch(g.type, { s: (g.s0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0 })
    }
  }

  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId)
    if (!pointers.current.size) {
      gesture.current = null
      setDragging(false)
      setGuides({})
    }
  }

  const add = (t: WidgetType) => {
    const info = WIDGET_INFO[t]
    setWidgets((ws) => [...ws, clampWidget({ type: t, x: 0.5, y: 0.55, s: info.def }, W, H)])
    setSel(t)
    setPalette(false)
  }
  const remove = (t: WidgetType) => {
    setWidgets((ws) => ws.filter((w) => w.type !== t))
    setSel(null)
  }
  const resize = (t: WidgetType, k: number) => patch(t, { s: find(t)!.s * k })
  const applyPreset = (ws: Widget[]) => {
    setWidgets(ws.map((w) => clampWidget({ ...w }, W, H)))
    setSel(null)
    setPalette(false)
  }

  const selected = sel ? find(sel) : null
  const selBox = selected && W ? widgetBox(selected, W, H) : null
  const missing = WIDGET_ORDER.filter((t) => !widgets.some((w) => w.type === t))
  const chip = light ? 'border-black/10 bg-white/80 text-[#0d0e12]' : 'border-white/12 bg-[#101116]/85 text-white'

  return (
    <div
      ref={root}
      className="fixed inset-0 touch-none select-none overflow-hidden"
      style={{ background: studioPadBackground(skin) }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {W > 0 && (
        <>
          <CustomBackdrop skin={skin} />
          {/* Grille discrète pour juger l'alignement */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: `linear-gradient(${light ? '#000' : '#fff'} 1px, transparent 1px), linear-gradient(90deg, ${light ? '#000' : '#fff'} 1px, transparent 1px)`, backgroundSize: `${W / 20}px ${H / 10}px` }} />
          {guides.x !== undefined && <div className="pointer-events-none absolute inset-y-0 w-px" style={{ left: guides.x * W, background: skin.accent }} />}
          {guides.y !== undefined && <div className="pointer-events-none absolute inset-x-0 h-px" style={{ top: guides.y * H, background: skin.accent }} />}

          {widgets.map((w) => (
            <div key={w.type} className={cls('transition-opacity', sel && sel !== w.type && dragging && 'opacity-60')}>
              <WidgetArt widget={w} W={W} H={H} model={model} skin={skin} />
            </div>
          ))}

          {selected && selBox && (
            <>
              <div
                className="pointer-events-none absolute border-2 border-dashed"
                style={{ left: selBox.cx - selBox.w / 2 - 6, top: selBox.cy - selBox.h / 2 - 6, width: selBox.w + 12, height: selBox.h + 12, borderColor: skin.accent, borderRadius: WIDGET_INFO[selected.type].aspect > 1.3 ? selBox.h * 0.5 : '9999px', boxShadow: `0 0 24px ${alpha(skin.accent, 0.35)}` }}
              />
              <div className="pointer-events-none absolute whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white" style={{ left: selBox.cx, top: Math.max(4, selBox.cy - selBox.h / 2 - 30), transform: 'translateX(-50%)', background: skin.accent }}>
                {widgetLabel(selected.type, model)}
              </div>
              <div
                data-handle
                aria-label="Redimensionner"
                className="absolute grid size-7 place-items-center rounded-full border-2 border-white text-white shadow-lg"
                style={{ left: selBox.cx + selBox.w / 2 - 8, top: selBox.cy + selBox.h / 2 - 8, background: skin.accent }}
              >
                <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 10h6V4M10 10 3 3" />
                </svg>
              </div>
            </>
          )}

          {/* Barre d'outils */}
          <div data-ui className={cls('absolute left-1/2 top-2 flex -translate-x-1/2 items-center gap-1 rounded-full border p-1 backdrop-blur-xl transition-opacity', chip, dragging && 'pointer-events-none opacity-20')}>
            <button aria-label="Annuler" onClick={onCancel} className="grid size-8 place-items-center rounded-full hover:bg-black/5">
              <X className="size-4" />
            </button>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 24))}
              aria-label="Nom de la manette"
              maxLength={32}
              className="w-28 rounded-full bg-transparent px-2 py-1 text-center text-xs font-semibold outline-none focus:bg-black/5"
            />
            <button onClick={() => setPalette(true)} className={cls('flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium', light ? 'bg-black/5' : 'bg-white/10')}>
              <Plus className="size-3.5" /> Touches
            </button>
            <button onClick={() => onSave({ ...initial, name: name.trim() || 'Ma manette', widgets })} className="flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white" style={{ background: skin.accent }}>
              <Check className="size-3.5" /> Enregistrer
            </button>
          </div>

          {/* Touche sélectionnée : taille et suppression */}
          {selected && !dragging && (
            <div data-ui className={cls('animate-rise absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border p-1 backdrop-blur-xl', chip)}>
              <button aria-label="Réduire" onClick={() => resize(selected.type, 1 / 1.1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5">
                <Minus className="size-4" />
              </button>
              <span className="w-24 text-center text-xs font-medium tabular-nums">
                Taille {Math.round(((selected.s - WIDGET_INFO[selected.type].min) / (WIDGET_INFO[selected.type].max - WIDGET_INFO[selected.type].min)) * 100)} %
              </span>
              <button aria-label="Agrandir" onClick={() => resize(selected.type, 1.1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5">
                <Plus className="size-4" />
              </button>
              <button onClick={() => remove(selected.type)} className="ml-1 flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-500/10">
                <Trash2 className="size-3.5" /> Retirer
              </button>
            </div>
          )}

          {!selected && !palette && widgets.length > 0 && (
            <p data-ui className={cls('pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-4 py-1.5 text-[11px] backdrop-blur-xl', chip)}>
              Glissez une touche pour la déplacer · pincez ou tirez la poignée pour la redimensionner
            </p>
          )}

          {palette && <Palette model={model} skin={skin} missing={missing} onAdd={add} onPreset={applyPreset} onClose={() => setPalette(false)} />}
        </>
      )}
    </div>
  )
}

function Palette({ model, skin, missing, onAdd, onPreset, onClose }: { model: ControllerModel; skin: Skin; missing: WidgetType[]; onAdd: (t: WidgetType) => void; onPreset: (w: Widget[]) => void; onClose: () => void }) {
  const groups = [...new Set(missing.map((t) => WIDGET_INFO[t].group))]
  return (
    <div data-ui className="animate-fade absolute inset-0 z-20 flex items-end justify-center bg-black/45 p-3 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="animate-rise max-h-full w-[min(760px,100%)] overflow-y-auto rounded-3xl border border-white/10 bg-[#0e0f14]/95 p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="font-display text-lg font-bold">Ajouter des touches</div>
          <button aria-label="Fermer" onClick={onClose} className="grid size-8 place-items-center rounded-full bg-white/5 hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">Partir d'un modèle</span>
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => onPreset(p.widgets)} className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white/80 hover:border-white/40 hover:text-white">
              {p.name}
            </button>
          ))}
        </div>
        {missing.length === 0 && <p className="mt-4 text-sm text-white/50">Toutes les touches sont déjà placées.</p>}
        {groups.map((g) => (
          <div key={g} className="mt-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">{g}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {missing
                .filter((t) => WIDGET_INFO[t].group === g)
                .map((t) => {
                  const info = WIDGET_INFO[t]
                  const BW = 76
                  const BH = 52
                  const s = Math.min(0.82, (0.85 * BW) / (BH * info.aspect))
                  return (
                    <button key={t} onClick={() => onAdd(t)} className="flex w-[92px] flex-col items-center gap-1 rounded-2xl bg-white/[0.05] px-2 py-2 hover:bg-white/10">
                      <span className="relative block" style={{ width: BW, height: BH }}>
                        <WidgetArt widget={{ type: t, x: 0.5, y: 0.5, s }} W={BW} H={BH} model={model} skin={skin} />
                      </span>
                      <span className="max-w-full truncate text-[11px] font-medium text-white/80">{widgetLabel(t, model)}</span>
                    </button>
                  )
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
