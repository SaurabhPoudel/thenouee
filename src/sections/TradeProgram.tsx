import hanging from '../assets/nouee-hanging.webp'
import { site } from '../config/site'
import { useAtelier } from '../state/atelier'

const { hsWool, hsSilk, rex } = site.compliance
const terms = [
  ['Trade terms', 'Preferred terms for verified designers and architects, set out in your formal project quotation'],
  ['Dimensions', 'Any size from 60 cm to 10 m a side, knotted to your drawing'],
  ['CAD support', `A dedicated drawing for each room, to exact scale, within ${site.responseHours} hours`],
  ['Your label', 'A custom woven back-label with your brand, the fibre percentages, “Hand-Knotted in Nepal” and care instructions'],
]
const papers = [
  ['Customs code', `HS ${hsWool} for wool. HS ${hsSilk} where silk is more than half of the pile.`],
  ...(rex ? [['European Union', `Preferential origin under REX ${rex}`]] : []),
  ['United Kingdom', 'Eligible under the Developing Countries Trading Scheme (DCTS)'],
  ['Dyes', 'AZO-free and REACH compliant'],
]

const Rows = ({ rows }: { rows: string[][] }) => (
  <dl>
    {rows.map(([k, v]) => (
      <div key={k} className="grid gap-x-6 border-t border-line py-4 last:border-b sm:max-md:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[10rem_minmax(0,1fr)]">
        <dt>{k}</dt><dd className="max-w-[52ch] text-muted [overflow-wrap:anywhere]">{v}</dd>
      </div>
    ))}
  </dl>
)

export function TradeProgram() {
  const { openForm } = useAtelier()
  return (
    <section id="trade" className="scroll-mt-[72px]">
      <div className="md:grid md:grid-cols-2">
        <img src={hanging} loading="lazy" alt="A weaving in ivory, oat and charcoal, hung on a plaster wall in slanting light." className="aspect-[5/6] w-full object-cover md:h-full" />
        <div className="gutter flex flex-col items-center justify-center py-24 text-center">
          <h2 className="max-w-[9em]">Custom dimensions &amp; trade program</h2>
          <p className="lead mt-8 max-w-[19em]">For interior designers, architects and boutique hotels, project by project.</p>
          <button type="button" className="btn mt-10" onClick={() => openForm('brief')}>Request a Formal Quote</button>
        </div>
      </div>
      <div className="gutter grid gap-x-16 gap-y-16 py-[clamp(80px,14vh,150px)] lg:grid-cols-2 xl:gap-x-24">
        <div><h3 className="lead mb-5">What the trade receives</h3><Rows rows={terms} /></div>
        <div><h3 className="lead mb-5">Papers that travel with the rug</h3><Rows rows={papers} /></div>
      </div>
    </section>
  )
}
