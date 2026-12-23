import pile from '../assets/nouee-pile.webp'
import yarns from '../assets/nouee-yarns.webp'

export function Materials() {
  return (
    <section id="materials" className="mt-[clamp(110px,20vh,220px)] bg-stone md:grid md:grid-cols-2">
      <img src={yarns} loading="lazy" alt="Skeins of wool and silk in ivory, oat, clay and charcoal, laid on linen." className="aspect-[4/5] w-full object-cover md:h-full" />
      <div className="gutter flex flex-col items-center justify-center py-20 text-center">
        <h2>Wool and silk</h2>
        <p className="mt-8 max-w-[38ch] text-[16px] leading-relaxed">Tibetan wool gives the ground its depth. Silk brings the light. You set the balance, and we match each yarn to your Pantone or ARS reference before a knot is tied.</p>
        <img src={pile} loading="lazy" alt="Close view of cut pile in ivory and oat, with carved lines." className="mt-12 aspect-[4/3] w-full max-w-[420px] object-cover" />
      </div>
    </section>
  )
}
