import type { ReactNode } from 'react'
import { Choice } from '../components/Choice'
import { Money } from '../components/Money'
import { RugViewer } from '../components/RugViewer'
import { SideInput } from '../components/SideInput'
import { colourways, designs, knotQualities, sizePresets } from '../config/catalogue'
import { fx } from '../config/guide-prices'
import { site } from '../config/site'
import { areaLabel, colourwayOf, designOf, fibre, hsCode, presetOf, qualityOf } from '../lib/describe'
import { guidePrice } from '../lib/pricing'
import { useAtelier } from '../state/atelier'

const word = (text: string, on: boolean) => (
  <span className={`flex min-h-10 items-center underline-offset-[7px] transition-colors duration-300 ${on ? 'underline decoration-bronze decoration-1' : 'text-muted hover:text-ink'}`}>{text}</span>
)
const legend = (name: string, value: ReactNode) => <span className="flex justify-between gap-6">{name}<span className="text-right text-muted">{value}</span></span>
const bands = (c: readonly string[]) => `linear-gradient(${c[0]} 50%, ${c[1]} 50% 78%, ${c[2]} 78%)`

export function Studio() {
  const { spec, setSpec, openForm, currency } = useAtelier()
  const { min, max } = site.leadTimeWeeks
  const design = designOf(spec)
  return (
    <section id="studio" className="scroll-mt-[72px] pt-[clamp(110px,20vh,220px)]">
      <div className="gutter pb-14 text-center md:pb-20">
        <h2>The bespoke studio</h2>
        <p className="mx-auto mt-6 max-w-[44ch] text-[16px] text-muted">Set the design, knot, fibre and size. The rug and its guide price follow as you go.</p>
      </div>
      <div id="studio-rug" className="scroll-mt-[71px] border-y border-line lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(25rem,31vw,31rem)]">
        <div className="sticky top-[72px] z-20 bg-ground max-lg:border-b max-lg:border-line lg:h-[calc(100svh-72px)] lg:min-h-[560px]">
          <RugViewer />
        </div>
        <div className="gutter flex flex-col gap-8 pb-12 pt-8 lg:px-10">
          <Choice
            name="design" legend={legend('Signature motif', design.name)} options={designs.map((d) => d.id)} value={spec.design} onChange={(id) => setSpec({ design: id })}
            className="mt-2 grid grid-cols-6 gap-2"
            render={(id, on) => {
              const d = designs.find((x) => x.id === id)!
              return (
                <span className={`block border-b pb-2 transition-colors duration-300 ${on ? 'border-ink' : 'border-transparent'}`}>
                  <img src={d.art} alt="" className={`aspect-[4/5] w-full object-cover transition-opacity duration-300 ${on ? '' : 'opacity-75 hover:opacity-100'}`} />
                  <span className="sr-only">{d.name}</span>
                </span>
              )
            }}
          />
          <Choice
            name="colourway" legend={legend('Colourway', colourwayOf(spec).name)} options={colourways.map((c) => c.id)} value={spec.colourway} onChange={(colourway) => setSpec({ colourway })}
            className="mt-2 grid grid-cols-4 gap-2"
            render={(id, on) => {
              const c = colourways.find((x) => x.id === id)!
              return (
                <span className={`block border-b pb-2 transition-colors duration-300 ${on ? 'border-ink' : 'border-transparent'}`}>
                  <span className="block h-11" style={{ background: bands(c.ramp ? [c.ramp[2], c.ramp[1], c.ramp[0]] : design.yarns) }} />
                  <span className="sr-only">{c.name}</span>
                </span>
              )
            }}
          />
          <Choice
            name="knots" legend={legend('Knot quality', qualityOf(spec).material)} options={knotQualities.map((k) => k.value)} value={spec.knots} onChange={(knots) => setSpec({ knots })}
            className="flex gap-7" render={(v, on) => word(`${v}-Knot`, on)}
          />
          <div>
            <div className="flex justify-between gap-6"><label htmlFor="silk">Silk</label><output htmlFor="silk" className="tnum text-muted">{fibre(spec.silkPct)}</output></div>
            <input id="silk" type="range" min={0} max={100} value={spec.silkPct} className="slider" aria-valuetext={`${spec.silkPct}% silk`} onChange={(e) => setSpec({ silkPct: Number(e.target.value) })} />
          </div>
          <div>
            <Choice
              name="size" legend={legend('Dimensions', <span className="tnum">{areaLabel(spec)}</span>)} options={sizePresets.map((p) => p.id)} value={presetOf(spec)?.id ?? null}
              onChange={(id) => { const p = sizePresets.find((x) => x.id === id)!; setSpec({ widthCm: p.widthCm, lengthCm: p.lengthCm }) }}
              className="flex flex-wrap justify-between gap-x-3" render={(id, on) => word(sizePresets.find((p) => p.id === id)!.label, on)}
            />
            <div className="mt-3 grid grid-cols-2 gap-6">
              <SideInput id="studio-width" label="Width, cm" value={spec.widthCm} onChange={(widthCm) => setSpec({ widthCm })} />
              <SideInput id="studio-length" label="Length, cm" value={spec.lengthCm} onChange={(lengthCm) => setSpec({ lengthCm })} />
            </div>
          </div>
          {/* On wide screens the quote stays in sight while the choices scroll past behind it. */}
          <div className="border-t border-line bg-ground pt-5 lg:sticky lg:bottom-0 lg:-mx-10 lg:px-10 lg:pb-6">
            <p>Estimated Retail Guide <span className="whitespace-nowrap">(Custom-Made to Order)</span></p>
            <Money usd={guidePrice(spec)} className="figure mt-2 block" />
            <p className="mt-3 text-[14px] leading-normal text-muted">Verified interior designers &amp; architects receive preferred trade terms with their formal project quotation.</p>
            <button type="button" className="btn mt-5 w-full px-4" onClick={() => openForm('brief', true)}>Request Formal Quote &amp; Trade Rate</button>
          </div>
          <p className="text-[14px] text-muted">The guide includes delivery. Import VAT and sales tax are extra. {min} to {max} weeks from deposit to finished rug. Customs code HS {hsCode(spec.silkPct)}.{currency !== 'USD' && ` Converted from US dollars at the ${fx.asOf} rate.`}</p>
        </div>
      </div>
    </section>
  )
}
