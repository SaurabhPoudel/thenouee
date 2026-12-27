import { useState } from 'react'
import { Drawer } from '../components/Drawer'
import { pieces, type Piece } from '../config/catalogue'
import { designOf } from '../lib/describe'
import { useAtelier } from '../state/atelier'

export function Collections() {
  const { setSpec } = useAtelier()
  const [open, setOpen] = useState<Piece | null>(null)
  // Keeps the last piece on the page while the drawer slides away.
  const [last, setLast] = useState<Piece>(pieces[0])
  const show = (p: Piece) => { setLast(p); setOpen(p) }
  const load = (p: Piece) => {
    setSpec({ design: p.design, colourway: 'natural', ...p.size }); setOpen(null)
    requestAnimationFrame(() => document.getElementById('studio-rug')?.scrollIntoView())
  }
  return (
    <section id="collections" className="scroll-mt-[72px]">
      <h2 className="gutter py-[clamp(90px,17vh,180px)] text-center">Signature collections</h2>
      {/* The pieces open like the spreads of a book: a picture to the edge, then a quiet page. */}
      <ul>
        {pieces.map((p, i) => (
          <li key={p.design}>
            <button type="button" onClick={() => show(p)} aria-haspopup="dialog" className="group block w-full md:grid md:grid-cols-2">
              <span className={`block overflow-hidden bg-stone ${i % 2 ? 'md:order-2' : ''}`}>
                <img src={p.image} alt={p.alt} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.018]" style={{ objectPosition: p.crop }} />
              </span>
              <span className="gutter flex flex-col items-center justify-center py-14 text-center md:py-10">
                <span className="font-serif text-[clamp(2.3rem,1.4rem+3vw,4.4rem)] font-medium leading-none tracking-[-0.02em]">{designOf(p).name}</span>
                <span className="mt-6 max-w-[34ch] text-balance text-[16px] leading-relaxed">{p.line}</span>
                <span className="link mt-6 group-hover:decoration-ink">View the piece</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Drawer open={!!open} labelledBy="piece-title" onClose={() => setOpen(null)}><Detail piece={last} onLoad={() => load(last)} /></Drawer>
    </section>
  )
}

function Detail({ piece, onLoad }: { piece: Piece; onLoad: () => void }) {
  return (
    <>
      <h2 id="piece-title" className="text-[2.7rem]">{designOf(piece).name}</h2>
      <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed">{piece.text}</p>
      <img src={piece.image} alt={piece.alt} className="mt-7 w-full bg-stone" />
      {piece.detail && <img src={piece.detail.image} alt={piece.detail.alt} className="mt-3 aspect-[4/3] w-full bg-stone object-cover" />}
      <button type="button" onClick={onLoad} className="btn mt-8 w-full">Open in the Bespoke Studio</button>
      <p className="mt-4 text-muted">Made to order. Choose the size, knot, fibre and colour there and see a guide price.</p>
    </>
  )
}
