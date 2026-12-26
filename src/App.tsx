import { InquiryDialog } from './components/InquiryDialog'
import { Collections } from './sections/Collections'
import { Footer } from './sections/Footer'
import { Header } from './sections/Header'
import { Hero } from './sections/Hero'
import { Materials } from './sections/Materials'
import { Process } from './sections/Process'
import { Studio } from './sections/Studio'
import { Questions } from './sections/Questions'
import { Quote } from './sections/Quote'
import { TradeProgram } from './sections/TradeProgram'
import { Works } from './sections/Works'
import { AtelierProvider } from './state/atelier'

export function App() {
  return (
    <AtelierProvider>
      <a href="#main" className="fixed left-4 top-3 z-50 -translate-y-20 bg-ink px-4 py-2 text-ground focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />
        <Collections />
        <Works />
        <Materials />
        <Studio />
        <Process />
        <Quote />
        <TradeProgram />
        <Questions />
      </main>
      <Footer />
      <InquiryDialog />
    </AtelierProvider>
  )
}
