import kit from '../assets/nouee-kit.webp'
import { useAtelier } from '../state/atelier'

export function Quote() {
  const { openForm } = useAtelier()
  return (
    <section id="quote" className="scroll-mt-[72px] bg-stone md:grid md:grid-cols-[5fr_7fr]">
      <div className="gutter flex flex-col items-center justify-center py-24 text-center">
        <h2>For Interiors <br />That Endure</h2>
        <p className="mt-8 max-w-[38ch] text-[16px] leading-relaxed">Tell us about the room, the drawing or the rug you have in mind. We will reply personally.</p>
        <button type="button" className="btn mt-10" onClick={() => openForm('brief')}>Request a Quote</button>
      </div>
      <img src={kit} loading="lazy" alt="Skeins of yarn, a knotted sample and a bowl of coloured wool on linen." className="aspect-square w-full object-cover object-[0%_50%] md:h-full" />
    </section>
  )
}
