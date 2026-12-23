import { fx, guideRates } from '../config/guide-prices'
import { areaSqm } from './describe'
import type { Currency, Spec } from './types'

/** Guide price in USD, delivered. Convert and round only for display. */
export function guidePrice(spec: Spec) {
  const sqm = areaSqm(spec), rate = guideRates.perSqm[spec.knots], { base, upToSqm, perExtraSqm } = guideRates.perRug
  return (rate.base + spec.silkPct * rate.perSilkPct) * sqm + base + Math.max(0, sqm - upToSqm) * perExtraSqm
}

/** Visitors only ever see the guide to the nearest 50, in any currency. */
export const roundGuide = (amount: number) => Math.round(amount / 50) * 50

const formats = Object.fromEntries((['GBP', 'EUR', 'USD'] as const).map((c) => [
  c, new Intl.NumberFormat('en-GB', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }),
])) as Record<Currency, Intl.NumberFormat>

export const convert = (usd: number, to: Currency) => usd * fx.perUsd[to]
export const formatMoney = (amount: number, c: Currency) => formats[c].format(amount)
export const guideLabel = (spec: Spec, c: Currency) => formatMoney(roundGuide(convert(guidePrice(spec), c)), c)
