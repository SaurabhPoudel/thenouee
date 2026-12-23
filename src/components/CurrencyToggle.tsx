import type { Currency } from '../lib/types'
import { useAtelier } from '../state/atelier'
import { Choice } from './Choice'

const symbols: Record<Currency, string> = { GBP: '£', EUR: '€', USD: '$' }

export function CurrencyToggle({ id, compact }: { id: string; compact?: boolean }) {
  const { currency, setCurrency } = useAtelier()
  return (
    <Choice
      name={`currency-${id}`} legend="Currency" hideLegend options={['GBP', 'EUR', 'USD'] as const} value={currency} onChange={setCurrency}
      className="-mx-1.5 flex"
      render={(c, on) => (
        <span className={`flex h-11 items-center whitespace-nowrap px-1.5 transition-opacity duration-300 ${on ? 'underline decoration-1 underline-offset-[7px]' : 'opacity-75 hover:opacity-100'}`}>
          <span className="sr-only">{c}</span><span aria-hidden="true">{compact ? symbols[c] : `${c} ${symbols[c]}`}</span>
        </span>
      )}
    />
  )
}
