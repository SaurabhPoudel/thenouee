import type { colourways, designs } from '../config/catalogue'

export type ColourwayId = (typeof colourways)[number]['id']
export type DesignId = (typeof designs)[number]['id']
export type Knots = 60 | 100
export type Currency = 'GBP' | 'EUR' | 'USD'

export interface Spec {
  design: DesignId
  colourway: ColourwayId
  knots: Knots
  silkPct: number
  widthCm: number
  lengthCm: number
}
