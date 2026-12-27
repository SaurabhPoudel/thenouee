import { useState, type FormEvent } from 'react'
import { Logo } from '../components/Logo'
import { site } from '../config/site'
import { useAtelier } from '../state/atelier'
import { useWorks } from '../lib/works'
import { mailLink, submitInquiry } from '../lib/submit'

type State = 'idle' | 'sending' | 'sent' | 'email' | 'failed' | 'invalid'
const { hsWool, hsSilk, rex } = site.compliance

export function Footer() {
  const { openForm } = useAtelier()
  const works = useWorks()
  return (
    <footer className="gutter border-t border-line pb-10 pt-[clamp(80px,13vh,150px)]">
      <div className="md:grid md:grid-cols-12 md:gap-x-6">
        <div className="md:col-span-5"><TradeList /></div>
        <div className="mt-20 grid gap-10 sm:grid-cols-3 md:col-span-6 md:col-start-7 md:mt-3">
          <div className="sm:col-span-3">
            <h3 className="font-sans text-[15px] font-normal">Write to us</h3>
            <a href={`mailto:${site.email}`} className="lead mt-2 inline-block underline decoration-bronze decoration-1 underline-offset-[7px] hover:decoration-ink">{site.email}</a>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <button type="button" onClick={() => openForm('contact')} className="text-muted underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink">Contact us</button>
              {site.social.map((s) => <a key={s.name} href={s.url} target="_blank" rel="noopener" className="text-muted underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink">{s.name}</a>)}
            </p>
          </div>
          {site.offices.map((o) => {
            const lines = [o.address, o.phone, o.email].filter(Boolean)
            return lines.length > 0 && (
              <div key={o.name}>
                <h3 className="font-sans text-[15px] font-normal">{o.name}</h3>
                <p className="mt-2 whitespace-pre-line text-muted">{lines.join('\n')}</p>
              </div>
            )
          })}
        </div>
      </div>
      <Logo className="mt-24 block w-full md:mt-36" />
      <div className="mt-10 border-t border-line pt-6 md:grid md:grid-cols-12 md:gap-x-6">
        <p className="md:col-span-5">{site.brandLine}</p>
        <div className="mt-8 grid gap-3 text-[14px] text-muted [overflow-wrap:anywhere] md:col-span-6 md:col-start-7 md:mt-0">
          <p>Every rug is made to order. Guide prices include delivery and exclude import VAT and sales tax. Your formal quotation confirms the final price.</p>
          <p>HS {hsWool} for wool and HS {hsSilk} for mostly silk pile. {rex && `EU preferential origin, REX ${rex}. `}UK DCTS eligible. AZO-free, REACH-compliant dyes.</p>
          <p>{import.meta.env.SSR || works?.length ? <><a href="/works/" className="underline underline-offset-4 hover:text-ink">Our works</a> shows photographs and videos of real rugs. All other pictures are digital visualisations of designs taken from real rugs.</> : 'Pictures are digital visualisations of designs taken from real rugs.'} Each rug is knotted by hand and will differ in tone and line.</p>
        </div>
      </div>
    </footer>
  )
}

function TradeList() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<State>('idle')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setState('invalid'); document.getElementById('list-email')?.focus(); return }
    setState('sending')
    try { setState(await submitInquiry('list', email.trim())) } catch (error) { console.error(error); setState('failed') }
  }
  return (
    <>
      <h2 className="text-[clamp(2.2rem,1.6rem+1.6vw,3.2rem)]">Join the trade list</h2>
      <p className="mt-4 max-w-[38ch] text-muted">New designs, yarn colours and trade news by email.</p>
      {state === 'sent' ? <p role="status" className="mt-8">Thank you. {email.trim()} is on the list.</p> : (
        <form noValidate onSubmit={submit} className="mt-6 max-w-[430px]">
          <label htmlFor="list-email" className="sr-only">Email</label>
          <div className="flex items-end gap-5">
            <input id="list-email" type="email" autoComplete="email" placeholder="Your email" value={email} aria-invalid={state === 'invalid'} aria-describedby="list-status" onChange={(e) => { setEmail(e.target.value); setState('idle') }} className="field" />
            <button type="submit" disabled={state === 'sending'} className="link shrink-0">{state === 'sending' ? 'Joining…' : 'Join'}</button>
          </div>
          <p id="list-status" role="status" className="mt-3 min-h-6 text-[14px]">
            {state === 'invalid' && <span className="text-[#a33a24]">Enter an email like name@studio.com</span>}
            {state === 'failed' && <span className="text-[#a33a24]">This didn’t send. Please try again in a moment, or <a href={mailLink('list', email.trim())} className="underline underline-offset-4">send it by email</a>.</span>}
            {state === 'email' && <a href={mailLink('list', email.trim())} className="underline underline-offset-4">One last step: send us the request by email</a>}
          </p>
        </form>
      )}
    </>
  )
}
