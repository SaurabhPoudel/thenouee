import { useEffect, useState } from 'react'
import { sizeLimitsCm } from '../config/site'

/** Keeps what the visitor is typing, and passes on only sizes that can be woven. */
export function SideInput({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (cm: number) => void }) {
  const [text, setText] = useState(String(Math.round(value)))
  const { min, max } = sizeLimitsCm
  const n = Number(text)
  const ok = text.trim() !== '' && n >= min && n <= max
  useEffect(() => { setText((t) => (Math.round(Number(t)) === Math.round(value) ? t : String(Math.round(value)))) }, [value])
  return (
    <div>
      <label htmlFor={id} className="block text-muted">{label}</label>
      <input
        id={id} type="number" inputMode="decimal" min={min} max={max} value={text} className={`field tnum ${ok ? '' : 'border-[#a33a24]'}`}
        aria-invalid={!ok} aria-describedby={ok ? undefined : `${id}-error`}
        onChange={(e) => {
          setText(e.target.value)
          const v = Number(e.target.value)
          if (e.target.value.trim() !== '' && v >= min && v <= max) onChange(v)
        }}
        onBlur={() => { if (!ok) setText(String(Math.round(value))) }}
      />
      {!ok && <p id={`${id}-error`} className="mt-1.5 text-sm text-[#a33a24]">Enter {min} to {max} cm</p>}
    </div>
  )
}
