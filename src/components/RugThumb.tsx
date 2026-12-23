import { useEffect, useRef } from 'react'
import { paint, weave } from '../lib/art'
import type { Spec } from '../lib/types'

/** Small flat drawing of a rug, painted on a canvas. */
export function RugThumb({ spec, detail = 40_000, className = '' }: { spec: Spec; detail?: number; className?: string }) {
  const { design, colourway, widthCm, lengthCm } = spec
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let old = false
    weave(design, colourway, widthCm / 100, lengthCm / 100, detail)
      .then((map) => { if (!old && ref.current) paint(ref.current, map) })
      .catch((e) => console.warn('The rug drawing could not be painted.', e))
    return () => { old = true }
  }, [design, colourway, widthCm, lengthCm, detail])
  return <canvas ref={ref} aria-hidden="true" width={widthCm} height={lengthCm} className={className} />
}
