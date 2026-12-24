import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { colourways, defaultSpec, designs, knotQualities } from '../config/catalogue'
import { sizeLimitsCm } from '../config/site'
import type { Currency, Spec } from '../lib/types'
import { load, save } from './storage'

export type FormTab = 'contact' | 'brief'

interface Atelier {
  spec: Spec
  setSpec: (patch: Partial<Spec>) => void
  currency: Currency
  setCurrency: (c: Currency) => void
  /** Which form is open, if any. `fromStudio` attaches the studio spec to the brief. */
  form: { tab: FormTab; fromStudio: boolean } | null
  openForm: (tab: FormTab, fromStudio?: boolean) => void
  closeForm: () => void
}

const Context = createContext<Atelier | null>(null)
const KEY = 'nouee:studio'

const isOneOf = <T,>(list: readonly T[], v: unknown): v is T => list.includes(v as T)
const validSide = (n: unknown) => typeof n === 'number' && n >= sizeLimitsCm.min && n <= sizeLimitsCm.max

/** Saved specs may come from an older version of the site, so check every field. */
function cleanSpec(s: Partial<Spec>): Spec {
  const d = defaultSpec
  const sized = validSide(s.widthCm) && validSide(s.lengthCm)
  return {
    design: isOneOf(designs.map((x) => x.id), s.design) ? s.design : d.design,
    colourway: isOneOf(colourways.map((x) => x.id), s.colourway) ? s.colourway : d.colourway,
    knots: isOneOf(knotQualities.map((q) => q.value), s.knots) ? s.knots : d.knots,
    silkPct: typeof s.silkPct === 'number' && s.silkPct >= 0 && s.silkPct <= 100 ? Math.round(s.silkPct) : d.silkPct,
    widthCm: sized ? s.widthCm! : d.widthCm,
    lengthCm: sized ? s.lengthCm! : d.lengthCm,
  }
}

export function AtelierProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(() => load(KEY, { spec: defaultSpec, currency: 'GBP' as Currency }))
  const [spec, setWhole] = useState(() => cleanSpec(saved.spec ?? {}))
  const [currency, setCurrency] = useState<Currency>(isOneOf(['GBP', 'EUR', 'USD'] as const, saved.currency) ? saved.currency : 'GBP')
  const [form, setForm] = useState<Atelier['form']>(null)

  useEffect(() => save(KEY, { spec, currency }), [spec, currency])

  const setSpec = useCallback((patch: Partial<Spec>) => setWhole((s) => ({ ...s, ...patch })), [])
  const openForm = useCallback((tab: FormTab, fromStudio = false) => setForm({ tab, fromStudio }), [])
  const closeForm = useCallback(() => setForm(null), [])

  const value = useMemo(
    () => ({ spec, setSpec, currency, setCurrency, form, openForm, closeForm }),
    [spec, setSpec, currency, form, openForm, closeForm],
  )
  return <Context value={value}>{children}</Context>
}

export function useAtelier() {
  const v = useContext(Context)
  if (!v) throw new Error('useAtelier must be used inside AtelierProvider')
  return v
}
