import { useEffect, useState } from 'react'

export interface WorkMedia { type: 'photo' | 'video'; file: string; small: string; width: number; height: number }
/** One rug or one moment in the workshop, added on the private page at /add/ and kept by public/works/api.php. */
export interface Work { id: string; title: string; details: string; media: WorkMedia[] }

export const worksApi = '/works/api.php'
export const mediaUrl = (file: string) => `/works/media.php/${file}`

let request: Promise<Work[]> | undefined
/** A host without PHP, or the single-file preview, has no works. */
const load = () => (request ??= import.meta.env.MODE === 'single' ? Promise.resolve([]) : fetch(worksApi).then((r) => r.json()).then((r) => r.works as Work[]).catch(() => []))

/** The works, newest first. Null until they are here, which is also what the prerendered page gets. */
export function useWorks() {
  const [works, setWorks] = useState<Work[] | null>(null)
  useEffect(() => { void load().then(setWorks) }, [])
  return works
}
