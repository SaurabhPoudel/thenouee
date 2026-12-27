import dragons from '../assets/art/dragons.webp'
import dragonsPile from '../assets/art/dragons-pile.webp'
import glacier from '../assets/art/glacier.webp'
import glacierPile from '../assets/art/glacier-pile.webp'
import patchwork from '../assets/art/patchwork.webp'
import patchworkPile from '../assets/art/patchwork-pile.webp'
import summit from '../assets/art/summit.webp'
import summitPile from '../assets/art/summit-pile.webp'
import tiger from '../assets/art/tiger.webp'
import tigerPile from '../assets/art/tiger-pile.webp'
import dragonsRoom from '../assets/dragons-room.webp'
import glacierRoom from '../assets/glacier-room.webp'
import tigerFloor from '../assets/tiger-floor.webp'
import patchworkRoom from '../assets/patchwork-room.webp'
import summitRoom from '../assets/summit-room.webp'
import tigerRoom from '../assets/tiger-room.webp'
import type { DesignId, Spec } from '../lib/types'

/**
 * `art` is the flat drawing the loom follows and `pile` its carving (white is full height).
 * All were traced from photographs of real rugs, straightened and with the light evened out.
 * `ratio` is the width of the drawing over its length. A figurative design keeps its whole drawing at any size, with plain `ground` around it when the shape is very
 * different. An abstract one is cropped instead. `focus` is the spot shown in the close view, as a share of the drawing.
 */
export const designs = [
  { id: 'tiger', name: 'Tiger & Phoenix', art: tiger, pile: tigerPile, ratio: 2 / 3, figurative: true, ground: '#9FB0B1', focus: [0.3, 0.5], yarns: ['#9FB0B1', '#B9700F', '#22343A'] },
  { id: 'dragons', name: 'Twin Dragons', art: dragons, pile: dragonsPile, ratio: 2 / 3, figurative: true, ground: '#83786F', focus: [0.68, 0.68], yarns: ['#83786F', '#C2762B', '#2F3A3A'] },
  { id: 'glacier', name: 'Glacier', art: glacier, pile: glacierPile, ratio: 2 / 3, figurative: false, ground: '#C9D6DE', focus: [0.62, 0.62], yarns: ['#DCE1E3', '#B4C8D6', '#4F6B69'] },
  { id: 'patchwork', name: 'Brocade Patchwork', art: patchwork, pile: patchworkPile, ratio: 2 / 3, figurative: false, ground: '#24456B', focus: [0.5, 0.3], yarns: ['#24456B', '#E8961A', '#6B5423'] },
  { id: 'summit', name: 'Summit', art: summit, pile: summitPile, ratio: 1, figurative: false, ground: '#8DB9DC', focus: [0.47, 0.3], yarns: ['#8DB9DC', '#A8441C', '#3A3438'] },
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

export interface Piece { image: string; crop?: string; alt: string; detail?: { image: string; alt: string }; line: string; text: string; design: DesignId; /** Opens in the studio at this size, when the drawing is not 2:3. */ size?: Pick<Spec, 'widthCm' | 'lengthCm'> }

/** The gallery. Each piece opens in a drawer and can be loaded into the studio. */
export const pieces: Piece[] = [
  {
    image: tigerRoom, alt: 'The Tiger & Phoenix design in sage, orange and teal, hung on a sunlit plaster wall.',
    detail: { image: tigerFloor, alt: 'The same design on an oak floor, in a plaster room with a linen sofa.' },
    line: 'A tiger looks up. A phoenix comes down through the cloud.',
    text: 'A tiger turns to meet a phoenix among drifting clouds. The sage ground carries a quiet lattice, and a border of cloud and wave opens at two corners.',
    design: 'tiger',
  },
  {
    image: dragonsRoom, alt: 'The Twin Dragons rug on an oak floor, in a plaster room with tall steel windows.',
    line: 'Two dragons cross a ground of broken colour.',
    text: 'Two dragons, scaled in charcoal and teal, wind in opposite directions over worn blocks of saffron, indigo, crimson and moss.',
    design: 'dragons',
  },
  {
    image: glacierRoom, crop: '50% 100%', alt: 'The Glacier rug in ice blue and deep green on an oak floor, beside a travertine bench.',
    line: 'Ice, snow and the dark water beneath.',
    text: 'Snow and blue ice break over deep green, in close tones that shift with the light. The most architectural of them all.',
    design: 'glacier',
  },
  {
    image: patchworkRoom, alt: 'The Brocade Patchwork design in blue, gold and saffron, hung on a studio wall.',
    line: 'Old brocade under blocks of new colour.',
    text: 'Scrolling lotus in gold on blue, half hidden by blocks of saffron, rust, ivory and forest green with frayed edges.',
    design: 'patchwork',
  },
  {
    image: summitRoom, alt: 'The Summit design, a climber in orange on a peak of prayer flags, hung on a plaster wall.',
    line: 'One arm raised, above the clouds.',
    text: 'A climber in orange sits among prayer flags at the top of a mountain, with cloud and deep blue sky beyond. A photograph, translated into knots.',
    design: 'summit', size: { widthCm: 244, lengthCm: 244 },
  },
]

export const defaultSpec: Spec = { design: 'tiger', colourway: 'natural', knots: 100, silkPct: 20, widthCm: 183, lengthCm: 274 }
