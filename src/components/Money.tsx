import { useEffect, useRef } from 'react'
import { convert, formatMoney, roundGuide } from '../lib/pricing'
import { Spring } from '../scene/spring'
import { useAtelier } from '../state/atelier'

/** A guide price, always in round steps. It glides to its new value when the spec or currency changes. */
export function Money({ usd, className = '' }: { usd: number; className?: string }) {
  const { currency } = useAtelier()
  const target = roundGuide(convert(usd, currency))
  const el = useRef<HTMLSpanElement>(null)
  const spring = useRef<Spring>(null)
  spring.current ??= new Spring(target, 160)

  useEffect(() => {
    const s = spring.current!
    const show = () => { if (el.current) el.current.textContent = formatMoney(roundGuide(s.value), currency) }
    s.target = target
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { s.snap(); show(); return }
    let last = performance.now()
    let id = requestAnimationFrame(function tick(now) {
      const moving = s.tick(Math.min(0.05, Math.max(0, now - last) / 1000))
      last = now
      if (!moving || Math.abs(s.value - target) < 0.4) s.snap(target)
      show()
      if (s.value !== target) id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [target, currency])

  return (
    <span className={`tnum ${className}`}>
      <span aria-hidden="true" ref={el} />
      <span className="sr-only">{formatMoney(target, currency)}</span>
    </span>
  )
}
