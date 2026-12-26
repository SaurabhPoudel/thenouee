import { ALL_FORMATS, BlobSource, BufferTarget, CanvasSink, Conversion, Input, Mp4OutputFormat, Output, Quality } from 'mediabunny'

/** Files ready for the site. Making them anew also leaves out where they were taken, which phones write into the originals. */
export interface Prepared { type: 'photo' | 'video'; file: Blob; small: Blob }

export const maxVideoMinutes = 3
const photoSide = 2000, smallSide = 900, videoSide = 1280

/** Its message is shown as it is. */
export class CannotUse extends Error {}

export async function prepare(file: File, sound: boolean, onProgress: (share: number) => void): Promise<Prepared> {
  return /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name) ? video(file, sound, onProgress) : photo(file)
}

async function photo(file: File): Promise<Prepared> {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode().catch(() => { throw new CannotUse('This browser can’t open this photo. Save it as a JPEG and choose it again.') })
    const at = (side: number) => jpeg(image, image.naturalWidth, image.naturalHeight, side)
    return { type: 'photo', file: await at(photoSide), small: await at(smallSide) }
  } finally { URL.revokeObjectURL(image.src) }
}

async function jpeg(source: CanvasImageSource, width: number, height: number, side: number) {
  const scale = Math.min(1, side / Math.max(width, height)), canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale)
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(source, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('The photo could not be made'))), 'image/jpeg', 0.86))
}

/** Phones film in formats and sizes that many browsers can't play, so each video becomes a modest H.264 MP4 here, on the owner's own device. */
async function video(file: File, sound: boolean, onProgress: (share: number) => void): Promise<Prepared> {
  if (!('VideoEncoder' in window)) throw new CannotUse('This browser can’t prepare videos. Open this page in an up-to-date Chrome or Safari.')
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null)
    if (!track || !(await track.canDecode())) throw new CannotUse('This browser can’t open this video. Try from the phone that filmed it.')
    const start = await track.getFirstTimestamp(), length = await track.computeDuration() - start
    if (length > maxVideoMinutes * 60) throw new CannotUse(`This video is longer than ${maxVideoMinutes} minutes. Trim it on your phone and choose it again.`)

    const width = await track.getDisplayWidth(), height = await track.getDisplayHeight()
    const scale = Math.min(1, videoSide / Math.max(width, height)), even = (n: number) => Math.max(2, Math.round(n * scale / 2) * 2)
    const still = await new CanvasSink(track).getCanvas(start + Math.min(1, length / 2))
    if (!still) throw new CannotUse('This video has no picture in it.')
    const small = await jpeg(still.canvas, width, height, videoSide)

    const target = new BufferTarget()
    const { averagePacketRate: rate } = await track.computePacketStats(100)
    const conversion = await Conversion.init({
      input, output: new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }), tracks: 'primary', tags: {}, showWarnings: false,
      video: { codec: 'avc', width: even(width), height: even(height), fit: 'fill', quality: new Quality({ bitrate: 2_500_000 }), ...(rate > 31 && { frameRate: 30 }) },
      audio: sound ? { codec: 'aac' } : { discard: true },
    })
    if (!conversion.isValid || !conversion.utilizedTracks.some((t) => t.isVideoTrack())) throw new CannotUse('This browser can’t prepare videos. Open this page in an up-to-date Chrome or Safari.')
    if (sound && conversion.discardedTracks.some((d) => d.track.isAudioTrack())) throw new CannotUse('This browser can’t keep this video’s sound. Untick “Keep the sound” and try again.')
    conversion.onProgress = onProgress
    await conversion.execute()
    return { type: 'video', file: new Blob([target.buffer!], { type: 'video/mp4' }), small }
  } finally { input.dispose() }
}
