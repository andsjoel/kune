import { Link } from 'react-router'
import { PRODUCT } from '@/config/product'

export function AppLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" aria-label={PRODUCT.name} className="app-logo">
      <img src="/favicon.svg" alt="" width="38" height="38" />
      {!compact && (
        <span>
          kune<span className="logo-dot">.</span>
        </span>
      )}
    </Link>
  )
}
