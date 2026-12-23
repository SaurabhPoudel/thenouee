import { fieldName, fileField, forms, type FormId } from '../config/forms'
import { site } from '../config/site'

/** `email` means this host has no form service, so the visitor sends the request from their own mail app. */
export type Delivery = 'sent' | 'email'

/** Posts a form to Netlify, or to `formEndpoint` if one is set. Throws if it is refused. */
export async function submitInquiry(id: FormId, email: string, rows: [string, string][] = [], files: File[] = []): Promise<Delivery> {
  const url = site.formEndpoint || (__NETLIFY__ ? '/' : '')
  if (!url) return 'email'
  const { name, subject } = forms[id]
  const body = new FormData()
  body.append('form-name', name)
  body.append('subject', `${subject} from ${email}`)
  body.append('email', email)
  for (const [k, v] of rows) body.append(fieldName(k), v)
  files.forEach((f, i) => body.append(fileField(i), f, f.name))
  const res = await fetch(url, { method: 'POST', body, headers: { Accept: 'application/json, text/html' } })
  if (!res.ok) throw new Error(`The form service answered ${res.status}`)
  return 'sent'
}

/** The request as plain text, for an email. */
export const mailText = (email: string, rows: [string, string][] = []) => [...rows, ['Email', email]].map(([k, v]) => `${k}: ${v.replaceAll('\n', ', ')}`).join('\r\n')

/** A link that opens the visitor's mail app with the request written out. */
export function mailLink(id: FormId, email: string, rows: [string, string][] = []) {
  return `mailto:${site.email}?subject=${encodeURIComponent(forms[id].subject)}&body=${encodeURIComponent(mailText(email, rows))}`
}
