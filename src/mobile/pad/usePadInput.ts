import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { BTN, neutralState, type PadState } from '../../shared/protocol'
import { touchPulse } from '../haptics'
import { computeState, pick, type Control, type Pointer } from './engine'

/**
 * Gestion des doigts pour une manette : multi-touch, glissement d'une touche à l'autre,
 * clic L3 / R3 par pression brève sur un stick, vibration au toucher et relâchement en arrière-plan.
 */
export function usePadInput(onState: (s: PadState) => void) {
  const root = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [vis, setVis] = useState<PadState>(neutralState)
  const controls = useRef<Control[]>([])
  const pointers = useRef(new Map<number, Pointer>())
  const pulses = useRef(0)
  const prev = useRef<PadState>(neutralState())
  const onStateRef = useRef(onState)
  onStateRef.current = onState

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  const update = () => {
    const s = computeState(controls.current, pointers.current, pulses.current)
    const rising = s.b & ~prev.current.b & ~(BTN.LS | BTN.RS)
    if (rising || (s.lt && !prev.current.lt) || (s.rt && !prev.current.rt)) touchPulse()
    prev.current = s
    setVis(s)
    onStateRef.current(s)
  }

  // Tout relâcher si l'application passe en arrière-plan
  useEffect(() => {
    const release = () => {
      pointers.current.clear()
      pulses.current = 0
      update()
    }
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', release)
    return () => {
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', release)
      onStateRef.current(neutralState())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const local = (e: RPointerEvent) => {
    const r = root.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ui]')) return
    e.preventDefault()
    const { x, y } = local(e)
    const ctrl = pick(controls.current, x, y)
    if (ctrl < 0) return
    root.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { ctrl, x, y, t0: performance.now(), moved: 0 })
    update()
  }

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pointers.current.get(e.pointerId)
    if (!p) return
    const { x, y } = local(e)
    const c = controls.current[p.ctrl]
    if (c?.kind === 'stick') p.moved = Math.max(p.moved, Math.hypot(x - c.x, y - c.y) / c.r)
    // Glissement d'une touche à l'autre (boutons, tranches)
    if (c?.kind === 'button') {
      const next = pick(controls.current, x, y)
      if (next >= 0 && controls.current[next].kind === 'button') p.ctrl = next
    }
    p.x = x
    p.y = y
    update()
  }

  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pointers.current.get(e.pointerId)
    if (!p) return
    pointers.current.delete(e.pointerId)
    const c = controls.current[p.ctrl]
    // Appui bref sur un stick = clic L3 / R3
    if (c?.kind === 'stick' && performance.now() - p.t0 < 220 && p.moved < 0.35) {
      const mask = c.side === 'L' ? BTN.LS : BTN.RS
      pulses.current |= mask
      touchPulse()
      setTimeout(() => {
        pulses.current &= ~mask
        update()
      }, 110)
    }
    update()
  }

  return {
    root,
    size,
    vis,
    /** À appeler à chaque rendu avec les contrôles calculés pour la taille actuelle */
    setControls: (c: Control[]) => (controls.current = c),
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onContextMenu: (e: React.MouseEvent) => e.preventDefault() },
  }
}
