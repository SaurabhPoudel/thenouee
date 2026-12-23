import { useEffect, useState } from 'react'
import { CurrencyToggle } from '../components/CurrencyToggle'
import { Logo } from '../components/Logo'
import { site } from '../config/site'
import { useAtelier } from '../state/atelier'

const links = [['Collections', '#collections'], ['Bespoke Studio', '#studio'], ['Process', '#process'], ['Trade Program', '#trade']]

/** Clear over the opening picture, which carries the logo itself. The logo joins the bar once that has passed. */
export function Header() {
  const { openForm } = useAtelier()
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const word = document.getElementById('hero-logo')!
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: '-72px 0px 0px' })
    io.observe(word)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [open])
  const shown = solid || open
  return (
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-500 ${shown ? 'border-line bg-ground' : 'border-transparent'}`} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <div className="gutter grid h-[72px] grid-cols-[1fr_auto_1fr] items-center">
        <nav aria-label="Main" className="hidden gap-4 lg:flex xl:gap-8">
          {links.map(([name, href]) => <a key={href} href={href} className="flex min-h-11 items-center whitespace-nowrap underline-offset-[7px] hover:underline">{name}</a>)}
        </nav>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="min-h-11 justify-self-start lg:hidden">{open ? 'Close' : 'Menu'}</button>
        <a href="#top" onClick={() => setOpen(false)} aria-label={`${site.brandName}, back to top`} tabIndex={shown ? 0 : -1} className={`px-3 py-3 transition-opacity duration-500 ${shown ? '' : 'pointer-events-none opacity-0'}`}>
          <Logo className="w-[104px] lg:w-[124px]" />
        </a>
        <div className="flex items-center gap-7 justify-self-end">
          <CurrencyToggle id="bar" compact />
          <button type="button" onClick={() => openForm('swatch')} className="hidden min-h-11 whitespace-nowrap underline-offset-[7px] hover:underline lg:block">Request a Swatch Kit</button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Menu" className="gutter flex h-[calc(100dvh-72px)] flex-col items-center overflow-y-auto bg-ground pt-14 text-center lg:hidden">
          {links.map(([name, href]) => <a key={href} href={href} onClick={() => setOpen(false)} className="block py-3 font-serif text-[2.6rem] font-medium leading-tight tracking-[-0.02em]">{name}</a>)}
          <button type="button" onClick={() => { setOpen(false); openForm('swatch') }} className="link mt-10">Request a Swatch Kit</button>
        </nav>
      )}
    </header>
  )
}
