import type { ReactNode } from 'react'

/** A group of radio buttons that can look like anything. Arrow keys work natively. */
export function Choice<T extends string | number>({ name, legend, hideLegend, options, value, onChange, className, itemClass, render }: {
  name: string
  legend: ReactNode
  hideLegend?: boolean
  options: readonly T[]
  value: T | null
  onChange: (v: T) => void
  className: string
  itemClass?: string
  render: (v: T, selected: boolean) => ReactNode
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 w-full'}>{legend}</legend>
      <div className={className}>
        {options.map((o) => (
          <label key={o} className={`relative block min-w-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${itemClass ?? ''}`}>
            <input type="radio" name={name} value={o} checked={o === value} onChange={() => onChange(o)} className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0" />
            {render(o, o === value)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
