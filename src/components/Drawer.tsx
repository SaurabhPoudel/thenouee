import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

/** A panel that slides in from the right. Escape, the close button and a click outside all close it. */
export function Drawer({ open, labelledBy, onClose, children }: { open: boolean; labelledBy: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) { d.showModal(); d.scrollTop = 0 }
    if (!open && d.open) d.close()
    if (!open) return
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [open])
  return (
    <dialog
      ref={ref} aria-labelledby={labelledBy} onClose={() => open && onClose()}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="drawer m-0 ml-auto h-dvh max-h-none w-full max-w-[640px] overflow-y-auto overscroll-contain bg-ground text-ink"
    >
      <div className="min-h-full px-5 pb-12 pt-5 sm:px-12">
        <div className="flex justify-end">
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-3 grid h-11 w-11 place-items-center"><Icon d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
