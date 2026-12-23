import { useState } from 'react'
import type { FormId } from '../config/forms'
import { site } from '../config/site'
import { mailLink, mailText } from '../lib/submit'

/** Sends the request from the visitor's own mail app, or copies it for those without one. */
export function EmailInstead({ id, email, rows }: { id: FormId; email: string; rows: [string, string][] }) {
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const copy = () => navigator.clipboard.writeText(mailText(email, rows)).then(() => setCopied('yes'), () => setCopied('no'))
  return (
    <div className="mt-5">
      <a href={mailLink(id, email, rows)} className="btn w-full">Send by email</a>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        No email app here? <button type="button" onClick={copy} className="text-ink underline underline-offset-4">Copy the message</button> and send it to <a href={`mailto:${site.email}`} className="text-ink underline underline-offset-4">{site.email}</a>.{' '}
        <span role="status">{copied === 'yes' ? 'Copied.' : copied === 'no' ? 'Your browser blocked the copy.' : ''}</span>
      </p>
    </div>
  )
}
