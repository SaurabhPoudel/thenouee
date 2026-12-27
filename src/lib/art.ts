import { colourways, designs } from '../config/catalogue'
import type { ColourwayId, DesignId } from './types'

/** One texel per knot, up to a size cap. RGB is the yarn colour, A the pile height. */
export interface KnotMap { data: Uint8Array; width: number; height: number }
interface Art { rgb: Uint8ClampedArray; pile: Uint8ClampedArray; w: number; h: number; low: number; high: number }

/** Width over length of the drawings. */
const ART_RATIO = 2 / 3
/** A figurative drawing may be widened or narrowed by this much before plain ground is added. */
const STRETCH = 1.2

const cache = new Map<DesignId, Promise<Art>>()

async function pixels(src: string, w: number, h: number) {
  const img = new Image()
  img.src = src
  await img.decode()
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h).data
}

export function loadArt(id: DesignId): Promise<Art> {
  let art = cache.get(id)
  if (!art) {
    const d = designs.find((x) => x.id === id)!, w = 768, h = 1152
    art = Promise.all([pixels(d.art, w, h), pixels(d.pile, w, h)]).then(([rgb, pile]) => {
      const count = new Uint32Array(256)
      for (let i = 0; i < rgb.length; i += 64) count[Math.round(luma(rgb[i], rgb[i + 1], rgb[i + 2]))]++
      const at = (share: number) => { let n = 0, v = 0; const stop = (rgb.length / 64) * share; while (v < 255 && (n += count[v]) < stop) v++; return v }
      return { rgb, pile, w, h, low: at(0.02), high: at(0.98) }
    })
    art.catch(() => cache.delete(id))
    cache.set(id, art)
  }
  return art
}

const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** How the drawing sits on a rug of this shape: share of the drawing seen across and along. */
export function fitArt(id: DesignId, ratio: number): [number, number] {
  const r = ratio / ART_RATIO
  if (!designs.find((x) => x.id === id)!.figurative) return r > 1 ? [1, 1 / r] : [r, 1]
  const rest = r / Math.min(STRETCH, Math.max(1 / STRETCH, r))
  return rest > 1 ? [rest, 1] : [1, 1 / rest]
}

/** Lays the drawing out knot by knot for one rug and dyes it. */
export async function weave(id: DesignId, colourway: ColourwayId, widthM: number, lengthM: number, maxKnots = 700_000): Promise<KnotMap> {
  const art = await loadArt(id), ratio = widthM / lengthM
  const height = Math.max(8, Math.round(Math.sqrt(maxKnots / ratio))), width = Math.max(8, Math.round(height * ratio))
  const [sx, sy] = fitArt(id, ratio)
  const ramp = colourways.find((c) => c.id === colourway)!.ramp?.map(rgbOf)
  const dye = ramp && Uint8Array.from({ length: 768 }, (_, i) => {
    const t = Math.min(1, Math.max(0, ((i / 3 | 0) - art.low) / Math.max(1, art.high - art.low))) * 2
    const k = Math.min(1, Math.floor(t)), c = i % 3
    return ramp[k][c] + (ramp[k + 1][c] - ramp[k][c]) * (t - k)
  })
  const data = new Uint8Array(width * height * 4)
  // Outside the drawing the rug is plain ground, at the height of low pile.
  const plain = rgbOf(designs.find((d) => d.id === id)!.ground)
  if (dye) { const y = Math.round(luma(plain[0], plain[1], plain[2])) * 3; for (let c = 0; c < 3; c++) plain[c] = dye[y + c] }
  const place = (t: number, n: number) => (t < 0 || t >= 1 ? -1 : Math.floor(t * n))
  const columns = Int32Array.from({ length: width }, (_, i) => place(0.5 + ((i + 0.5) / width - 0.5) * sx, art.w))
  for (let j = 0, o = 0; j < height; j++) {
    const row = place(0.5 + ((j + 0.5) / height - 0.5) * sy, art.h)
    for (let i = 0; i < width; i++, o += 4) {
      if (row < 0 || columns[i] < 0) { data[o] = plain[0]; data[o + 1] = plain[1]; data[o + 2] = plain[2]; data[o + 3] = 190; continue }
      const p = (row * art.w + columns[i]) * 4
      const r = art.rgb[p], g = art.rgb[p + 1], b = art.rgb[p + 2]
      if (dye) {
        const y = Math.round(luma(r, g, b)) * 3
        data[o] = dye[y]; data[o + 1] = dye[y + 1]; data[o + 2] = dye[y + 2]
      } else { data[o] = r; data[o + 1] = g; data[o + 2] = b }
      data[o + 3] = art.pile[p]
    }
  }
  return { data, width, height }
}

/** Flat 2D drawing, for thumbnails and for browsers without WebGL. */
export function paint(canvas: HTMLCanvasElement, map: KnotMap) {
  canvas.width = map.width
  canvas.height = map.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const img = ctx.createImageData(map.width, map.height)
  for (let i = 0; i < map.data.length; i += 4) {
    const shade = 0.72 + 0.28 * (map.data[i + 3] / 255)
    for (let c = 0; c < 3; c++) img.data[i + c] = map.data[i + c] * shade
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

/** Metres between knots, from knots per square inch. */
export const knotPitch = (perSqInch: number) => 0.0254 / Math.sqrt(perSqInch)
