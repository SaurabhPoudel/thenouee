import { site } from '../config/site'

export type Delivery = 'sent' | 'not-connected'

/** Posts a form to the configured inbox. Throws if the inbox refuses it. */
export async function submitInquiry(fields: Record<string, string>, files: File[]): Promise<Delivery> {
  if (!site.formEndpoint) return 'not-connected'
  const body = new FormData()
  for (const [k, v] of Object.entries(fields)) body.append(k, v)
  for (const f of files) body.append('files', f, f.name)
  const res = await fetch(site.formEndpoint, { method: 'POST', body, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`The form endpoint answered ${res.status}`)
  return 'sent'
}
