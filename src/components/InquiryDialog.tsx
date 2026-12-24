import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { defaultSpec } from '../config/catalogue'
import { fx } from '../config/guide-prices'
import { site } from '../config/site'
import { areaLabel, hsCode, rugName, sizeLabel, specTag } from '../lib/describe'
import { guideLabel } from '../lib/pricing'
import { submitInquiry, type Delivery } from '../lib/submit'
import { SideInput } from './SideInput'
import { useAtelier, type FormTab } from '../state/atelier'
import { clear, load, save } from '../state/storage'
import { Choice } from './Choice'
import { EmailInstead } from './EmailInstead'
import { FileDrop } from './FileDrop'
import { Drawer } from './Drawer'
import { RugThumb } from './RugThumb'

const DRAFT = 'nouee:draft'
const blank = {
  name: '', studio: '', email: '', message: '', location: '', notes: '', role: 'Designer or architect', website: '',
}
type Draft = typeof blank
type Errors = Partial<Record<keyof Draft, string>>
interface Receipt { tab: FormTab; delivery: Delivery; email: string; trade: boolean; rows: [string, string][] }

const required: Record<FormTab, [keyof Draft, string][]> = {
  contact: [['name', 'Enter your name'], ['email', 'Enter your email'], ['message', 'Enter your message']],
  brief: [['studio', 'Enter your studio or your name'], ['email', 'Enter your email'], ['location', 'Enter the project location']],
}
const tabs: { id: FormTab; name: string }[] = [{ id: 'brief', name: 'Formal quote' }, { id: 'contact', name: 'Contact us' }]

const roles = ['Designer or architect', 'Hotel or developer', 'Private client']

export function InquiryDialog() {
  const { form, openForm, closeForm, spec, setSpec, currency } = useAtelier()
  const panel = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Draft>(() => load(DRAFT, blank))
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const tab = form?.tab ?? 'brief'
  // Someone who has not designed a rug can still ask for a quote, in words.
  const designed = !!form?.fromStudio || JSON.stringify(spec) !== JSON.stringify(defaultSpec)
  const [include, setInclude] = useState(true)
  const withRug = designed && include

  useEffect(() => { if (receipt) { panel.current?.closest('dialog')?.scrollTo(0, 0); panel.current?.querySelector<HTMLElement>('[data-receipt]')?.focus({ preventScroll: true }) } }, [receipt])

  const set = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    setDraft(next); save(DRAFT, next)
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const close = () => { closeForm(); setReceipt(null); setStatus('idle'); setErrors({}) }

  const toStudio = () => { close(); requestAnimationFrame(() => document.getElementById('studio-rug')?.scrollIntoView()) }

  const collect = () => {
    const trade = draft.role !== roles[2]
    const rows: [string, string][] = tab === 'contact'
      ? [['Name', draft.name], ['Studio', draft.studio], ['Message', draft.message]]
      : [
          ['Quote for', draft.role], ['Studio', draft.studio], ['Website', trade ? draft.website : ''], ['Project location', draft.location],
          ...(withRug ? [
            ['Rug', rugName(spec)], ['Quality', specTag(spec)],
            ['Size', sizeLabel(spec)], ['Area', areaLabel(spec)], ['Customs code', `HS ${hsCode(spec.silkPct)}`],
            ['Estimated retail guide', guideLabel(spec, currency)],
          ] as [string, string][] : []),
          ['Notes', draft.notes], ['Files', files.map((f) => f.name).join(', ')],
        ]
    return rows.map(([k, v]) => [k, v.trim()] as [string, string]).filter(([, v]) => v)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found: Errors = {}
    for (const [key, message] of required[tab]) if (!String(draft[key]).trim()) found[key] = message
    if (!found.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) found.email = 'Enter an email like name@studio.com'
    setErrors(found)
    const first = required[tab].find(([k]) => found[k])
    if (first) { document.getElementById(`${tab}-${first[0]}`)?.focus(); return }

    const filled = collect()
    setStatus('sending')
    try {
      const delivery = await submitInquiry(
        tab, draft.email.trim(), tab === 'brief' && withRug ? [...filled, ['Exchange rates from', fx.asOf]] : filled, tab === 'brief' ? files : [],
      )
      setReceipt({ tab, delivery, email: draft.email.trim(), trade: draft.role !== roles[2], rows: filled })
      setStatus('idle')
      if (delivery === 'sent') { setDraft(blank); clear(DRAFT); setFiles([]) }
    } catch (error) {
      console.error(error)
      setStatus('failed')
    }
  }

  const input = (key: 'name' | 'studio' | 'email' | 'message' | 'location' | 'notes' | 'website', label: string, more: { type?: string; auto?: string; rows?: number; optional?: boolean; hint?: string } = {}) => {
    const id = `${tab}-${key}`
    const props = {
      id, name: key, value: draft[key], autoComplete: more.auto, placeholder: more.hint, 'aria-invalid': !!errors[key],
      'aria-describedby': errors[key] ? `${id}-error` : undefined, className: `field ${errors[key] ? 'border-[#a33a24]' : ''}`,
      onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
    }
    return (
      <div>
        <label htmlFor={id} className="mb-1.5 block text-[15px]">{label}{more.optional && <span className="text-muted"> (optional)</span>}</label>
        {more.rows ? <textarea rows={more.rows} {...props} /> : <input type={more.type ?? 'text'} {...props} />}
        {errors[key] && <p id={`${id}-error`} className="mt-1.5 text-sm text-[#a33a24]">{errors[key]}</p>}
      </div>
    )
  }

  return (
    <Drawer open={!!form} labelledBy="inquiry-title" onClose={close}>
      <div ref={panel}>
        {receipt ? <Confirmation receipt={receipt} onClose={close} /> : (
          <>
            <h2 id="inquiry-title" className="text-[2.5rem]">{tab === 'contact' ? 'Contact us' : 'Request a formal quote'}</h2>
            <div role="tablist" aria-label="Form" className="mt-6 grid grid-cols-2 border-b border-line"
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                const next = tab === 'contact' ? 'brief' : 'contact'
                openForm(next, form?.fromStudio); setErrors({}); document.getElementById(`tab-${next}`)?.focus()
              }}>
              {tabs.map((t) => (
                <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="inquiry-panel" tabIndex={tab === t.id ? 0 : -1}
                  onClick={() => { openForm(t.id, form?.fromStudio); setErrors({}) }}
                  className={`-mb-px min-h-12 border-b-2 text-[15px] ${tab === t.id ? 'border-ink font-medium' : 'border-transparent text-muted hover:text-ink'}`}>{t.name}</button>
              ))}
            </div>
            <form id="inquiry-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} noValidate onSubmit={submit} className="mt-7 grid gap-6">
              {tab === 'contact' ? (
                <>
                  <p className="text-[15px] leading-relaxed">Tell us about your project and we will be in touch personally.</p>
                  <div className="grid gap-6 sm:grid-cols-2">{input('name', 'Name', { auto: 'name' })}{input('studio', 'Studio', { auto: 'organization', optional: true })}</div>
                  {input('email', 'Email', { type: 'email', auto: 'email' })}
                  {input('message', 'Message', { rows: 6, hint: 'The room, the size, the timing, or a question' })}
                </>
              ) : (
                <>
                  {designed ? (
                    <label className="flex min-h-11 items-center gap-3 text-[15px]">
                      <input id="brief-rug" type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} className="h-5 w-5 accent-ink" />
                      Include the rug I designed in the studio
                    </label>
                  ) : (
                    <p className="text-[15px] leading-relaxed">Describe the rug you have in mind, or <button type="button" onClick={toStudio} className="underline underline-offset-4">design it in the studio</button> first.</p>
                  )}
                  {withRug && (
                    <>
                      <SpecCard onEdit={toStudio} />
                      <div className="grid grid-cols-2 gap-2">
                        <SideInput id="brief-width" label="Width, cm" value={spec.widthCm} onChange={(widthCm) => setSpec({ widthCm })} />
                        <SideInput id="brief-length" label="Length, cm" value={spec.lengthCm} onChange={(lengthCm) => setSpec({ lengthCm })} />
                      </div>
                    </>
                  )}
                  <Choice name="role" legend="The quote is for a" options={roles} value={draft.role} onChange={(role) => set({ role })} className="grid gap-x-2 sm:grid-cols-3" render={pill} />
                  <div className="grid gap-6 sm:grid-cols-2">{input('studio', draft.role === roles[2] ? 'Your name' : 'Studio name', { auto: draft.role === roles[2] ? 'name' : 'organization' })}{input('email', 'Email', { type: 'email', auto: 'email' })}</div>
                  {draft.role !== roles[2] && input('website', 'Studio website, to verify your trade rate', { type: 'url', auto: 'url', optional: true })}
                  {input('location', 'Project location', { hint: 'City and country' })}
                  {input('notes', withRug ? 'Notes' : 'Your project', { rows: 4, optional: true, hint: withRug ? 'Colour references, install date, anything unusual about the room' : 'The room, a rough size, colours, and when you need it' })}
                  <FileDrop files={files} onChange={setFiles} />
                </>
              )}
              {status === 'failed' && (
                <div className="border border-[#a33a24] px-4 py-4 text-[15px]">
                  <p role="alert">This didn’t send. Everything you typed is still here, so please try again in a moment, or send it from your own email{tab === 'brief' && files.length > 0 ? ' and attach your files' : ''}.</p>
                  <EmailInstead id={tab} email={draft.email.trim()} rows={collect()} />
                </div>
              )}
              <button type="submit" disabled={status === 'sending'} className="btn w-full">{status === 'sending' ? 'Sending…' : tab === 'contact' ? 'Send message' : 'Request formal quote'}</button>
            </form>
          </>
        )}
      </div>
    </Drawer>
  )
}

const pill = (v: string, on: boolean): ReactNode => (
  <span className={`flex min-h-12 items-center justify-center border-b px-2 text-[15px] ${on ? 'border-ink' : 'border-line text-muted hover:text-ink'}`}>{v}</span>
)

function SpecCard({ onEdit }: { onEdit: () => void }) {
  const { spec, currency } = useAtelier()
  return (
    <div className="flex items-center gap-4 py-2 sm:gap-6">
      <RugThumb spec={spec} detail={90_000} className="h-auto max-h-40 w-24 shrink-0 object-contain sm:w-28" />
      <div className="min-w-0 text-[15px] leading-relaxed">
        <p className="font-medium">{rugName(spec)}</p>
        <p className="text-muted">{specTag(spec)}<br />{sizeLabel(spec)}<br />Estimated retail guide {guideLabel(spec, currency)}</p>
        <button type="button" onClick={onEdit} className="min-h-11 underline underline-offset-4">Change this in the studio</button>
      </div>
    </div>
  )
}

function Confirmation({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  const sent = receipt.delivery === 'sent', hasFiles = receipt.rows.some(([k]) => k === 'Files'), brief = receipt.tab === 'brief', rug = receipt.rows.some(([k]) => k === 'Rug')
  return (
    <div data-receipt="" tabIndex={-1} className="outline-none">
      <h2 id="inquiry-title" className="text-[2.5rem]">{!sent ? 'One last step' : brief ? 'Your quote request is complete' : 'Your message is on its way'}</h2>
      <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">
        {!sent && <>Send this from your own email to finish. The details below are already written in the message{hasFiles ? ', so you only need to attach your files' : ''}. </>}
        {brief
          ? <>We’ll reply to <strong className="font-medium">{receipt.email}</strong> within {site.responseHours} hours {rug ? 'with a CAD render of your rug at exact scale and your formal quotation' : 'to agree the design and size for your formal quotation'}{receipt.trade ? ', including your trade rate once we have verified your practice' : ''}.</>
          : <>We’ll be in touch personally at <strong className="font-medium">{receipt.email}</strong>.</>}
      </p>
      {!sent && <EmailInstead id={receipt.tab} email={receipt.email} rows={receipt.rows} />}
      <dl className="mt-8 border-b border-line">
        {receipt.rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 border-t border-line py-3 text-[15px]">
            <dt className="text-muted">{k}</dt>
            <dd className="whitespace-pre-line [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={onClose} className={`${sent ? 'btn' : 'btn-light'} mt-8 w-full`}>Back to the site</button>
    </div>
  )
}
