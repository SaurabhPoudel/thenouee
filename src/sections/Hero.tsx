import knots from '../assets/nouee-knots.webp'
import wide from '../assets/nouee-room.webp'
import tall from '../assets/nouee-tiger.webp'
import { Logo } from '../components/Logo'
import { site } from '../config/site'
import { useAtelier } from '../state/atelier'

/** The logo stands on the plaster wall, as it does in the campaign picture. */
export function Hero() {
  const { openForm } = useAtelier()
  return (
    <>
      <section id="top" className="relative h-svh min-h-[600px] overflow-hidden bg-[#d9cfc2]">
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet={wide} />
          <img src={tall} fetchPriority="high" alt="A pale hand-knotted rug on an oak floor, in a sunlit plaster room." className="absolute inset-0 h-full w-full object-cover object-[34%_100%] [@media(min-aspect-ratio:1/1)]:object-[30%_70%]" />
        </picture>
        <div className="relative flex h-full flex-col px-[clamp(20px,7.6vw,150px)] pb-9 pt-[max(112px,15svh)] [@media(min-aspect-ratio:1/1)]:justify-center [@media(min-aspect-ratio:1/1)]:pb-[7svh] [@media(min-aspect-ratio:1/1)]:pt-[72px]">
          <div className="w-[min(62vw,340px)] [@media(min-aspect-ratio:1/1)]:w-[clamp(250px,26.8vw,520px)]">
            <h1>
              <span id="hero-logo" className="block"><span className="sr-only">{site.brandName}: </span><Logo className="block w-full" /></span>
              <span className="block font-sans font-normal mt-[8%] border-t border-[#8c6a4e]/60 pt-[7%] text-[clamp(1rem,1.62vw,1.95rem)] leading-tight [@media(min-aspect-ratio:1/1)]:text-[#6d4d36]">{site.brandLine}</span>
            </h1>
          </div>
          <div className="mt-auto flex flex-wrap gap-3 [@media(min-aspect-ratio:1/1)]:mt-[5.5svh]">
            <a href="#studio" className="btn px-6">Design your rug</a>
            <button type="button" className="btn-light px-6" onClick={() => openForm('brief')}>Request a Quote</button>
          </div>
        </div>
      </section>
      <section>
        <div className="gutter py-[clamp(90px,17vh,180px)] text-center">
          <h2 className="text-[clamp(3rem,1.4rem+6.4vw,8rem)]">Knotted to Order</h2>
          <p className="lead mx-auto mt-8 max-w-[25em]">Nouée is French for knotted. We tie each rug by hand in Kathmandu, to the design, fibre and exact size you choose.</p>
        </div>
        <img src={knots} loading="lazy" alt="Close view of rows of knots in ivory, clay and grey wool." className="aspect-[4/5] w-full object-cover md:aspect-[2/1]" />
      </section>
    </>
  )
}
