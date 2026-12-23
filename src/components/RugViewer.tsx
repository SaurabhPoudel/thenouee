import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import room from '../assets/room.webp'
import roomMask from '../assets/room-mask.png'
import { rugName, sizeLabel } from '../lib/describe'
import { guidePrice } from '../lib/pricing'
import type { Corners, RugStage, View } from '../scene/stage'
import { useAtelier } from '../state/atelier'
import { Choice } from './Choice'
import { Icon } from './Icon'
import { Money } from './Money'
import { RugThumb } from './RugThumb'

const views: Record<View, { name: string; long: string }> = {
  macro: { name: 'Weave', long: 'Close view of the weave' },
  room: { name: 'Room', long: 'View in a plaster room' },
  plan: { name: 'Plan', long: 'Plan from above, to scale' },
}

export function RugViewer() {
  const { spec } = useAtelier()
  const [view, setView] = useState<View>('room')
  /** The view on screen. The room is a fixed picture, so moving to or from it is a soft cut. */
  const [shown, setShown] = useState<View>('room')
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading')
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const stage = useRef<RugStage>(null)
  const latest = useRef({ spec, view })
  latest.current = { spec, view }

  useEffect(() => {
    let dead = false
    const watchers: { disconnect: () => void }[] = []
    const place = (c: Corners) => {
      const root = labels.current
      if (!root) return
      const mid = ([a, b]: [number, number][]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const centre = mid([mid(c.length) as [number, number], mid(c.width) as [number, number]])
      for (const key of ['length', 'width'] as const) {
        const el = root.querySelector<HTMLElement>(`[data-edge=${key}]`)!
        const m = mid(c[key]), dx = m[0] - centre[0], dy = m[1] - centre[1], n = Math.hypot(dx, dy) || 1
        el.style.transform = `translate(-50%, -50%) translate(${m[0] + (dx / n) * (el.offsetWidth / 2 + 28)}px, ${m[1] + (dy / n) * 20}px)`
      }
      root.querySelector<HTMLElement>('[data-metre]')!.style.width = `${c.metre}px`
    }
    const start = async () => {
      try {
        const { RugStage } = await import('../scene/stage')
        if (dead || !canvas.current || !box.current) return
        const s = new RugStage(canvas.current, { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, onProject: place, onWoven: () => setState('ready') })
        stage.current = s
        const fit = () => s.resize(box.current!.clientWidth, box.current!.clientHeight)
        fit()
        s.setSpec(latest.current.spec, true)
        s.setView(latest.current.view, true)
        const ro = new ResizeObserver(fit); ro.observe(box.current)
        const seen = new IntersectionObserver(([e]) => s.setVisible(e.isIntersecting)); seen.observe(box.current)
        watchers.push(ro, seen)
      } catch (e) {
        console.warn('3D preview is unavailable, showing the flat drawing.', e)
        if (!dead) setState('flat')
      }
    }
    // Start the scene when the studio is about to scroll into view.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); void start() } }, { rootMargin: '900px' })
    near.observe(box.current!)
    watchers.push(near)
    return () => { dead = true; watchers.forEach((w) => w.disconnect()); stage.current?.dispose(); stage.current = null }
  }, [])

  useEffect(() => { stage.current?.setSpec(spec) }, [spec])
  const cutting = view !== shown && (view === 'room' || shown === 'room')
  useEffect(() => {
    if (view === shown) return
    if (!cutting) { stage.current?.setView(view); setShown(view); return }
    const t = window.setTimeout(() => { stage.current?.setView(view, true); setShown(view) }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280)
    return () => window.clearTimeout(t)
  }, [view, shown, cutting])
  const inRoom = shown === 'room'

  const grip = useRef<{ id: number; x: number; y: number } | null>(null)
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    grip.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = grip.current
    if (g?.id === e.pointerId) {
      stage.current?.orbit((e.clientX - g.x) * 0.32, (e.clientY - g.y) * 0.25)
      g.x = e.clientX; g.y = e.clientY
    } else if (e.pointerType === 'mouse') {
      const r = e.currentTarget.getBoundingClientRect()
      stage.current?.hover(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
    }
  }
  const up = () => { grip.current = null }
  const keys = (e: KeyboardEvent) => {
    const s = stage.current
    const act = {
      ArrowLeft: () => s?.orbit(-8, 0), ArrowRight: () => s?.orbit(8, 0), ArrowUp: () => s?.orbit(0, 5), ArrowDown: () => s?.orbit(0, -5),
      '+': () => s?.zoom(0.85), '=': () => s?.zoom(0.85), '-': () => s?.zoom(1.18), '0': () => s?.resetView(),
    }[e.key]
    if (act) { e.preventDefault(); act() }
  }

  const tool = 'grid h-11 w-11 place-items-center text-ink opacity-70 transition-opacity hover:opacity-100'
  return (
    <div className="flex h-full flex-col">
      <div ref={box} className="relative overflow-hidden bg-stone max-lg:aspect-[4/3] max-lg:max-h-[46svh] max-lg:w-full lg:min-h-0 lg:flex-1">
        <img src={room} alt="" className={`absolute inset-0 h-full w-full object-cover object-[50%_80%] transition-opacity duration-300 ${inRoom && !cutting && state !== 'flat' ? 'opacity-100' : 'opacity-0'}`} />
        {state === 'flat' ? (
          <div className="grid h-full place-items-center p-8">
            <RugThumb spec={spec} detail={500_000} className="h-full w-full object-contain" />
            <p className="absolute inset-x-4 bottom-4 text-center text-sm text-muted">Your browser can’t show the 3D preview, so this is a flat drawing to scale.</p>
          </div>
        ) : (
          <>
            <canvas
              ref={canvas} tabIndex={0} role="img" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}
              aria-label={`${views[view].long} of ${rugName(spec)}, ${sizeLabel(spec)}.${inRoom ? '' : ' Arrow keys turn it, plus and minus zoom.'}`}
              className={`absolute inset-0 h-full w-full touch-pan-y transition-opacity duration-300 focus-visible:-outline-offset-4 ${inRoom ? '' : 'cursor-grab active:cursor-grabbing'} ${state === 'ready' && !cutting ? 'opacity-100' : 'opacity-0'}`}
              style={inRoom ? { maskImage: `url(${roomMask})`, maskSize: 'cover', maskPosition: '50% 80%' } : undefined}
            />
            {state === 'loading' && <div role="status" aria-label="Weaving your rug" className="thread absolute left-1/2 top-[72%] w-28 -translate-x-1/2" style={{ position: 'absolute' }} />}
            <div ref={labels} aria-hidden="true" className={`pointer-events-none absolute inset-0 text-sm text-ink transition-opacity duration-300 ${shown === 'plan' && view === 'plan' && state === 'ready' ? 'opacity-100 delay-500' : 'opacity-0'}`}>
              <span data-edge="length" className="tnum absolute left-0 top-0 whitespace-nowrap">{Math.round(spec.lengthCm)} cm</span>
              <span data-edge="width" className="tnum absolute left-0 top-0 whitespace-nowrap">{Math.round(spec.widthCm)} cm</span>
              <span className="absolute left-5 top-5 block">
                <span data-metre="" className="block h-1.5 border-x border-b border-ink" />
                <span className="mt-1 block">1 m</span>
              </span>
            </div>
            <div className={`absolute bottom-2 right-2 flex transition-opacity duration-300 ${inRoom ? 'invisible opacity-0' : 'opacity-100'}`}>
              <button type="button" className={tool} aria-label="Zoom in" onClick={() => stage.current?.zoom(0.8)}><Icon d="M8 3v10M3 8h10" /></button>
              <button type="button" className={tool} aria-label="Zoom out" onClick={() => stage.current?.zoom(1.25)}><Icon d="M3 8h10" /></button>
              <button type="button" className={tool} aria-label="Reset the view" onClick={() => stage.current?.resetView()}><Icon d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3M3.2 2.4v2.9h2.9" /></button>
            </div>
          </>
        )}
      </div>
      <div className="gutter flex items-center justify-between">
        <Choice
          name="view" legend="Preview" hideLegend options={['macro', 'room', 'plan'] as const} value={view} onChange={setView}
          className="flex gap-6 sm:gap-8"
          render={(v, on) => (
            <span title={views[v].long} className={`flex h-14 items-center underline-offset-[7px] transition-colors duration-300 ${on ? 'underline decoration-1' : 'text-muted hover:text-ink'}`}>
              {views[v].name}
            </span>
          )}
        />
        {/* On small screens the price panel is below the fold, so the price stays with the preview. */}
        <p aria-hidden="true" className="whitespace-nowrap lg:hidden"><span className="text-muted">Guide</span> <Money usd={guidePrice(spec)} /></p>
      </div>
    </div>
  )
}
