import { useState } from 'react'
import { Drawer } from '../components/Drawer'
import { Money } from '../components/Money'
import { knotQualities, pieces, type Piece } from '../config/catalogue'
import { areaLabel, designOf, fibre, sizeLabel, specTag } from '../lib/describe'
import { guidePrice } from '../lib/pricing'
import { useAtelier } from '../state/atelier'

const heritage = pieces.slice(0, 3), ground = pieces.slice(3)
/** The last three hang side by side at different widths, standing on one line. */
const widths = ['md:col-span-4', 'md:col-span-5', 'md:col-span-3']

export function Collections() {
  const { setSpec } = useAtelier()
  const [open, setOpen] = useState<Piece | null>(null)
  // Keeps the last piece on the page while the drawer slides away.
  const [last, setLast] = useState<Piece>(pieces[0])
  const show = (p: Piece) => { setLast(p); setOpen(p) }
  const load = (p: Piece) => {
    setSpec(p.spec); setOpen(null)
    requestAnimationFrame(() => document.getElementById('studio-rug')?.scrollIntoView())
  }
  return (
    <section id="collections" className="scroll-mt-[72px]">
      <h2 className="gutter py-[clamp(90px,17vh,180px)] text-center">Signature collections</h2>
      {/* Heritage pieces open like the spreads of a book: a picture to the edge, then a quiet page. */}
      <ul>
        {heritage.map((p, i) => (
          <li key={p.spec.design}>
            <button type="button" onClick={() => show(p)} aria-haspopup="dialog" className="group block w-full md:grid md:grid-cols-2">
              <span className={`block overflow-hidden bg-stone ${i % 2 ? 'md:order-2' : ''}`}>
                <img src={p.image} alt={p.alt} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.018]" style={{ objectPosition: p.crop }} />
              </span>
              <span className="gutter flex flex-col items-center justify-center py-14 text-center md:py-10">
                <span className="font-serif text-[clamp(2.3rem,1.4rem+3vw,4.4rem)] font-medium leading-none tracking-[-0.02em]">{designOf(p.spec).name}</span>
                <span className="mt-6 max-w-[34ch] text-balance text-[16px] leading-relaxed">{p.line}</span>
                <span className="mt-2 text-muted">{specTag(p.spec)}</span>
                <span className="link mt-6 group-hover:decoration-ink">View the piece</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <ul className="gutter grid gap-x-6 gap-y-16 pt-[clamp(80px,17vh,190px)] md:grid-cols-12 md:items-end">
        {ground.map((p, i) => (
          <li key={p.spec.design} className={widths[i]}>
            <button type="button" onClick={() => show(p)} aria-haspopup="dialog" className="group block w-full text-center">
              <span className="block overflow-hidden bg-stone">
                <img src={p.image} alt={p.alt} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.018]" style={{ objectPosition: p.crop }} />
              </span>
              <span className="mt-6 block font-serif text-[2rem] font-medium leading-none tracking-[-0.01em]">{designOf(p.spec).name}</span>
              <span className="mt-2.5 block text-muted">{specTag(p.spec)}</span>
            </button>
          </li>
        ))}
      </ul>
      <Drawer open={!!open} labelledBy="piece-title" onClose={() => setOpen(null)}><Detail piece={last} onLoad={() => load(last)} /></Drawer>
    </section>
  )
}

function Detail({ piece, onLoad }: { piece: Piece; onLoad: () => void }) {
  const { spec } = piece
  const facts: [string, string][] = [
    ['Knot density', `${spec.knots} knots per square inch`],
    ['Quality', knotQualities.find((k) => k.value === spec.knots)!.material],
    ['Wool and silk', fibre(spec.silkPct)],
    ['Dimensions', sizeLabel(spec)],
    ['Area', areaLabel(spec)],
  ]
  return (
    <>
      <h2 id="piece-title" className="text-[2.7rem]">{designOf(spec).name}</h2>
      <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed">{piece.text}</p>
      <img src={piece.image} alt={piece.alt} className="mt-7 w-full bg-stone" />
      {piece.detail && <img src={piece.detail.image} alt={piece.detail.alt} className="mt-3 aspect-[4/3] w-full bg-stone object-cover" />}
      <dl className="mt-8 border-b border-line">
        {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 border-t border-line py-3"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
        <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 border-t border-line py-3"><dt className="text-muted">Estimated retail guide</dt><dd><Money usd={guidePrice(spec)} /></dd></div>
      </dl>
      <button type="button" onClick={onLoad} className="btn mt-8 w-full">Open in the Bespoke Studio</button>
      <p className="mt-4 text-muted">Size, knot, fibre and colour can all be changed there.</p>
    </>
  )
}
