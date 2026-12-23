import { logo } from '../config/logo'

/** The wordmark. Size it by width; it takes the text colour. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={logo.viewBox} fill="currentColor" aria-hidden="true" className={className}>
      <path fillRule="evenodd" d={logo.path} />
    </svg>
  )
}
