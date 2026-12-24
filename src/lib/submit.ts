import { fieldName, fileField, forms, type FormId } from '../config/forms'
import { site } from '../config/site'

/** `email` means there is nowhere to post to, so the visitor sends the request from their own mail app. */
export type Delivery = 'sent' | 'email'

/** Posts a form to Netlify when it built the site, and otherwise to the mail script. Throws unless it is accepted. */
export async function submitInquiry(id: FormId, email: string, rows: [string, string][] = [], files: File[] = []): Promise<Delivery> {
  // The single-file preview has no server behind it.
  if (import.meta.env.MODE === 'single') return 'email'
  const body = new FormData()
  body.append('form-name', forms[id].name)
  body.append('subject', `${forms[id].subject} from ${email}`)
  body.append('email', email)
  for (const [k, v] of rows) body.append(fieldName(k), v)
  files.forEach((f, i) => body.append(fileField(i), f, f.name))
  const res = await fetch(__NETLIFY__ ? '/' : site.formEndpoint, { method: 'POST', body })
  // A server without PHP can answer 200 with some other page, so the script has to say so itself.
  const accepted = res.ok && (__NETLIFY__ || (await res.json().catch(() => null))?.ok === true)
  if (!accepted) throw new Error(`The form was not accepted (${res.status})`)
  return 'sent'
}

/** The request as plain text, for an email. */
export const mailText = (email: string, rows: [string, string][] = []) => [...rows, ['Email', email]].map(([k, v]) => `${k}: ${v.replaceAll('\n', ', ')}`).join('\r\n')

/** A link that opens the visitor's mail app with the request written out. */
export function mailLink(id: FormId, email: string, rows: [string, string][] = []) {
  return `mailto:${site.email}?subject=${encodeURIComponent(forms[id].subject)}&body=${encodeURIComponent(mailText(email, rows))}`
}
