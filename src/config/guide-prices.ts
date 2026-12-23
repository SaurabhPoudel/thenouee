/** Retail guide rates in USD, delivered. */
export const guideRates = {
  /** Per sqm: base + silkPct * perSilkPct. */
  perSqm: { 60: { base: 514, perSilkPct: 3.86 }, 100: { base: 657, perSilkPct: 5.37 } },
  /** Added once per rug, with a little more for each sqm above `upToSqm`. */
  perRug: { base: 857, upToSqm: 10, perExtraSqm: 71 },
} as const

/** Units of each currency per 1 USD. From ECB reference rates, 22 December 2026. */
export const fx = { asOf: '22 December 2026', perUsd: { USD: 1, GBP: 0.7821, EUR: 0.9355 } } as const
