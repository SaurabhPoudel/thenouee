import { defaultSpec, sizePresets } from '../config/catalogue'
import { site, sizeLimitsCm } from '../config/site'
import { guideLabel } from '../lib/pricing'
import { useWorks } from '../lib/works'
import { useAtelier } from '../state/atelier'
import type { Currency, Spec } from '../lib/types'

const { min, max } = site.leadTimeWeeks
const eightByTen = sizePresets.find((p) => p.id === '8x10')!
const example: Spec = { ...defaultSpec, widthCm: eightByTen.widthCm, lengthCm: eightByTen.lengthCm }
const guide = (spec: Partial<Spec>, c: Currency) => guideLabel({ ...example, ...spec }, c)

/** Plain answers, each complete on its own, because search engines and AI assistants quote them one at a time. */
const questions = (c: Currency, real: boolean): [string, string][] => [
  ['What is Nouée?', 'Nouée makes bespoke hand-knotted Tibetan rugs. Each one is knotted to order in Kathmandu, Nepal, for interior designers, architects and homes in the UK, Europe and the USA.'],
  ['How much does a bespoke hand-knotted rug cost?', `As a guide, an 8 × 10 ft (244 × 305 cm) rug costs about ${guide({ knots: 60, silkPct: 0 }, c)} in 60-knot wool, and about ${guide({ knots: 100, silkPct: 20 }, c)} in 100-knot wool with 20% silk. That includes delivery. Import VAT and sales tax are extra, and your formal quotation confirms the final price.`],
  ['How long does a custom rug take?', `${min} to ${max} weeks from deposit to finished rug. Once you approve it and pay the balance, delivery takes 5 to 7 days.`],
  ['What sizes can you make?', `Any size from ${sizeLimitsCm.min} cm to ${sizeLimitsCm.max / 100} m a side, knotted to your drawing.`],
  ['What is the difference between 60-knot and 100-knot?', 'The number is the knots in each square inch. 60-knot is made in heirloom wool. 100-knot is finer, so it holds more detail, and suits wool and silk together.'],
  ['How do I order a rug?', `Send a drawing, a photo of the room or a paint reference. We reply within ${site.responseHours} hours with a drawing at exact scale. A 50% deposit starts the work, and you see a video of the rug every week.`],
  ['Do you work with interior designers and architects?', 'Yes. Verified designers and architects receive preferred trade terms with their formal quotation, a drawing for each room, and a woven back-label with their own brand.'],
  ['Are the pictures photographs of finished rugs?', `${real ? 'The ones under Our works are: photographs and videos of real rugs, at thenouee.com/works. All other pictures are digital visualisations of designs taken from real rugs.' : 'No. They are digital visualisations of designs taken from real rugs.'} Each rug is knotted by hand and will differ in tone and line.`],
]

export function Questions() {
  const { currency } = useAtelier()
  const works = useWorks()
  return (
    <section id="questions" className="gutter scroll-mt-[72px] pb-[clamp(90px,17vh,180px)] pt-[clamp(30px,6vh,70px)]">
      <h2 className="text-center">Questions, answered</h2>
      <div className="mt-16 grid gap-x-16 md:mt-24 md:grid-cols-2 xl:gap-x-24">
        {questions(currency, import.meta.env.SSR || !!works?.length).map(([q, a]) => (
          <div key={q} className="border-t border-line pb-10 pt-5">
            <h3 className="lead">{q}</h3>
            <p className="mt-3 max-w-[56ch] text-muted">{a}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
