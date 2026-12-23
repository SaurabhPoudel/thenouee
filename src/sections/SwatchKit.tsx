import kit from '../assets/nouee-kit.webp'
import { useAtelier } from '../state/atelier'

export function SwatchKit() {
  const { openForm } = useAtelier()
  return (
    <section id="swatches" className="scroll-mt-[72px] bg-stone md:grid md:grid-cols-[5fr_7fr]">
      <div className="gutter flex flex-col items-center justify-center py-24 text-center">
        <h2>For Interiors <br />That Endure</h2>
        <p className="mt-8 max-w-[38ch] text-[16px] leading-relaxed">Judge the knot, the sheen and the colour in your own light. Ask for hand-knotted samples and a colour pom box, chosen for your project.</p>
        <button type="button" className="btn mt-10" onClick={() => openForm('swatch')}>Request a Swatch Kit</button>
      </div>
      <img src={kit} loading="lazy" alt="A knotted sample, skeins of yarn and a bowl of colour pom-poms on linen." className="aspect-square w-full object-cover object-[0%_50%] md:h-full" />
    </section>
  )
}
