import { colourways, designs, knotQualities, sizePresets } from '../config/catalogue'
import { site } from '../config/site'
import type { Spec } from './types'

export const designOf = (s: Pick<Spec, 'design'>) => designs.find((d) => d.id === s.design)!
export const colourwayOf = (s: Pick<Spec, 'colourway'>) => colourways.find((c) => c.id === s.colourway)!
export const qualityOf = (s: Pick<Spec, 'knots'>) => knotQualities.find((q) => q.value === s.knots)!
export const presetOf = (s: Pick<Spec, 'widthCm' | 'lengthCm'>) =>
  sizePresets.find((p) => Math.abs(p.widthCm - s.widthCm) < 0.01 && Math.abs(p.lengthCm - s.lengthCm) < 0.01)

export const rugName = (s: Pick<Spec, 'design' | 'colourway'>) => `${designOf(s).name}, ${colourwayOf(s).name.toLowerCase()}`

export function fibre(silkPct: number) {
  if (silkPct === 0) return '100% wool'
  if (silkPct === 100) return '100% silk'
  return `${100 - silkPct}% wool, ${silkPct}% silk`
}
export const specTag = (s: Pick<Spec, 'knots' | 'silkPct'>) => `${s.knots}-Knot, ${fibre(s.silkPct)}`
export const sizeLabel = (s: Pick<Spec, 'widthCm' | 'lengthCm'>) => {
  const p = presetOf(s)
  return `${Math.round(s.widthCm)} × ${Math.round(s.lengthCm)} cm${p ? ` (${p.label})` : ''}`
}

export const areaSqm = (s: Pick<Spec, 'widthCm' | 'lengthCm'>) => (s.widthCm * s.lengthCm) / 10_000
export const areaLabel = (s: Pick<Spec, 'widthCm' | 'lengthCm'>) => `${areaSqm(s).toFixed(2)} sqm, ${(areaSqm(s) * 10.7639104).toFixed(1)} sqft`

/** Rugs are classified by the fibre that weighs most in the pile. */
export const hsCode = (silkPct: number) => (silkPct > 50 ? site.compliance.hsSilk : site.compliance.hsWool)
