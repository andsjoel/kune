import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export function BackLink({ to }: { to: string }) {
  return (
    <Link className="button button-ghost back-link" to={to}>
      <ArrowLeft size={18} aria-hidden="true" />
      Voltar
    </Link>
  )
}
