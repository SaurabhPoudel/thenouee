import { worksApi, type Work } from '../lib/works'
import type { Prepared } from './prepare'

export class Refused extends Error {
  constructor(readonly reason: string) { super(reason) }
}

async function post(query: string, body: BodyInit) {
  const res = await fetch(`${worksApi}?${query}`, { method: 'POST', body })
  const answer = await res.json().catch(() => ({}))
  if (!res.ok) throw new Refused(typeof answer.error === 'string' ? answer.error : `status-${res.status}`)
  return answer
}

export const ask = async (what: 'sign-in' | 'sign-out' | 'save' | 'first' | 'delete', body: object = {}): Promise<Work[]> => (await post(`do=${what}`, JSON.stringify(body))).works
export const start = async (): Promise<{ works: Work[]; signedIn: boolean }> => {
  const res = await fetch(`${worksApi}?me`)
  if (!res.ok) throw new Error(`The server answered ${res.status}`)
  return res.json()
}

const pieceSize = 2_000_000
/** Sends a file in small pieces, so a weak connection loses only the last one. */
async function send(blob: Blob, extension: string, onSent: (bytes: number) => void) {
  const name = `${[...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')}.${extension}`
  for (let at = 0, misses = 0; at < blob.size;) {
    try {
      at = (await post(`do=piece&file=${name}&at=${at}`, blob.slice(at, at + pieceSize))).size
      misses = 0; onSent(at)
    } catch (error) {
      const final = error instanceof Refused && !error.reason.startsWith('status-')
      if (final || ++misses > 6) throw error
      await new Promise((r) => setTimeout(r, 1000 * 2 ** misses))
    }
  }
  return name
}

export interface Uploaded { type: 'photo' | 'video'; file: string; small: string }
export async function upload(p: Prepared, onProgress: (share: number) => void): Promise<Uploaded> {
  const small = await send(p.small, 'jpg', () => {})
  return { type: p.type, small, file: await send(p.file, p.type === 'video' ? 'mp4' : 'jpg', (n) => onProgress(n / p.file.size)) }
}
