import heritage from '../assets/art/heritage.webp'
import heritagePile from '../assets/art/heritage-pile.webp'
import ink from '../assets/art/ink.webp'
import inkPile from '../assets/art/ink-pile.webp'
import rooster from '../assets/art/rooster.webp'
import roosterPile from '../assets/art/rooster-pile.webp'
import stone from '../assets/art/stone.webp'
import stonePile from '../assets/art/stone-pile.webp'
import strata from '../assets/art/strata.webp'
import strataPile from '../assets/art/strata-pile.webp'
import tiger from '../assets/art/tiger.webp'
import tigerPile from '../assets/art/tiger-pile.webp'
import heritageRoom from '../assets/heritage-room.webp'
import inkRoom from '../assets/ink-room.webp'
import ivoryRoom from '../assets/ivory-room.webp'
import roosterRoom from '../assets/rooster-room.webp'
import stoneDetail from '../assets/stone-detail.webp'
import strataRoom from '../assets/strata-room.webp'
import tigerRoom from '../assets/tiger-room.webp'
import noueeTiger from '../assets/nouee-tiger.webp'
import type { Spec } from '../lib/types'

/**
 * `art` is the flat drawing the loom follows and `pile` its carving (white is full height).
 * A figurative design keeps its whole drawing at any size. An abstract one is cropped instead.
 * `focus` is the spot shown in the close view, as a share of the drawing.
 */
export const designs = [
  { id: 'heritage', name: 'Rooster & Tiger', art: heritage, pile: heritagePile, figurative: true, focus: [0.51, 0.635], yarns: ['#E1D3BA', '#A95F3F', '#3F3A35'] },
  { id: 'rooster', name: 'Rooster in Line', art: rooster, pile: roosterPile, figurative: true, focus: [0.85, 0.2], yarns: ['#DAD3C4', '#C2A47C', '#8D857B'] },
  { id: 'tiger', name: 'Tiger Relief', art: tiger, pile: tigerPile, figurative: true, focus: [0.42, 0.21], yarns: ['#A59D92', '#E3D3BC', '#6A4F3E'] },
  { id: 'strata', name: 'Ivory Strata', art: strata, pile: strataPile, figurative: false, focus: [0.72, 0.36], yarns: ['#DDD0BA', '#C5B49B', '#8A8178'] },
  { id: 'ink', name: 'Ink Strata', art: ink, pile: inkPile, figurative: false, focus: [0.36, 0.17], yarns: ['#C6B9AA', '#8D7E70', '#2B2725'] },
  { id: 'stone', name: 'Raw Stone', art: stone, pile: stonePile, figurative: false, focus: [0.68, 0.46], yarns: ['#E6E0D4', '#CDC1B0', '#AD9169'] },
] as const

/** `ramp` runs from the darkest yarn to the lightest. `natural` keeps the colours as drawn. */
export const colourways = [
  { id: 'natural', name: 'As drawn', ramp: null },
  { id: 'ivory', name: 'Undyed Ivory', ramp: ['#8F806C', '#CDBFA8', '#EFE8DA'] },
  { id: 'clay', name: 'Warm Clay', ramp: ['#4E3226', '#A0735A', '#DDBFA6'] },
  { id: 'charcoal', name: 'Charcoal', ramp: ['#1D1B19', '#48423D', '#94897C'] },
] as const

export const sizePresets = [
  [5, 8, 152, 244], [6, 9, 183, 274], [8, 10, 244, 305], [9, 12, 274, 366], [10, 14, 305, 427],
].map(([w, l, widthCm, lengthCm]) => ({ id: `${w}x${l}`, label: `${w}×${l} ft`, widthCm, lengthCm }))

export const knotQualities = [
  { value: 60, name: '60-Knot', material: 'Heirloom wool' },
  { value: 100, name: '100-Knot', material: 'Fine wool and silk' },
] as const

export interface Piece { image: string; crop?: string; alt: string; detail?: { image: string; alt: string }; line: string; text: string; spec: Spec }

/** The gallery. Each piece opens in a drawer and can be loaded into the studio. */
export const pieces: Piece[] = [
  {
    image: noueeTiger, crop: '50% 100%', alt: 'The Tiger Relief rug in ivory on an oak floor, beside a travertine bench in a plaster room.',
    detail: { image: tigerRoom, alt: 'The same design in clay and grey, under a travertine table in a panelled drawing room.' },
    line: 'The Tibetan tiger, carved in relief on ivory.',
    text: 'The Tibetan tiger rug, carved in relief. Stripes in silk catch the light and the wool ground stays matt. Shown here in ivory, and in clay and grey.',
    spec: { design: 'tiger', colourway: 'ivory', knots: 100, silkPct: 40, widthCm: 305, lengthCm: 427 },
  },
  {
    image: heritageRoom, alt: 'The Rooster & Tiger tapestry on a bronze rail, against a sunlit plaster wall.',
    line: 'A heritage tapestry of cloud, mountain and wave.',
    text: 'A rooster and a tiger share one ground of cloud, mountain and wave, in the manner of old Tibetan pictorial weaving. Every outline is carved by hand after the wash.',
    spec: { design: 'heritage', colourway: 'natural', knots: 100, silkPct: 30, widthCm: 183, lengthCm: 244 },
  },
  {
    image: roosterRoom, alt: 'The Rooster in Line rug on an oak floor, in a plaster room with tall steel windows.',
    line: 'The same bird, reduced to a few carved lines.',
    text: 'The same rooster, drawn with a few carved lines on undyed wool. The bird appears as you walk around it and settles back into the ground.',
    spec: { design: 'rooster', colourway: 'natural', knots: 100, silkPct: 20, widthCm: 244, lengthCm: 305 },
  },
  {
    image: strataRoom, alt: 'The Ivory Strata weaving on a plaster wall beside a travertine bench.',
    line: 'Raw ivory.',
    text: 'Contours of a hillside in ivory, oat and smoke. Low and high pile meet along each line, so the drawing is felt as much as seen.',
    spec: { design: 'strata', colourway: 'natural', knots: 60, silkPct: 0, widthCm: 183, lengthCm: 244 },
  },
  {
    image: stoneDetail, alt: 'Close view of ivory wool with patches of clay, beside a plaster wall.',
    detail: { image: ivoryRoom, alt: 'The Raw Stone rug on an oak floor, in a quiet plaster room.' },
    line: 'Architectural ground.',
    text: 'Weathered plaster, translated into wool. Ivory wears through to clay and stone, and no two passages repeat.',
    spec: { design: 'stone', colourway: 'natural', knots: 100, silkPct: 20, widthCm: 244, lengthCm: 305 },
  },
  {
    image: inkRoom, alt: 'The Ink Strata weaving on a studio wall, with swatches and drawings on a table.',
    line: 'Stone and ink.',
    text: 'The same terrain at dusk, with deep charcoal pools between bands of stone. Corded ridges follow each contour.',
    spec: { design: 'ink', colourway: 'natural', knots: 60, silkPct: 10, widthCm: 183, lengthCm: 244 },
  },
]

export const defaultSpec: Spec = { design: 'stone', colourway: 'natural', knots: 100, silkPct: 20, widthCm: 244, lengthCm: 305 }
