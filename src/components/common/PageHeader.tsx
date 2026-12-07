import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import { BackLink } from './BackLink'
import { PageTitleSlot } from './page-title-slot'

export function PageHeader({
  title,
  description,
  children,
  backTo,
}: {
  title: string
  description?: string
  children?: ReactNode
  backTo?: string
}) {
  const slot = useContext(PageTitleSlot)
  const backLink = backTo && <BackLink to={backTo} />
  if (slot)
    return (
      <>
        {createPortal(<h1 id="page-title">{title}</h1>, slot)}
        {backLink}
        {(description || children) && (
          <div className="page-header page-toolbar">
            {description && <p className="muted">{description}</p>}
            {children}
          </div>
        )}
      </>
    )
  return (
    <div className="page-header">
      <div>
        {backLink}
        <h1>{title}</h1>
        {description && <p className="muted mt-2">{description}</p>}
      </div>
      {children}
    </div>
  )
}
export function SectionHeader({
  title,
  icon: Icon,
  tone,
  to,
  linkLabel = 'Ver tudo',
}: {
  title: string
  icon?: LucideIcon
  tone?: string
  to?: string
  linkLabel?: string
}) {
  return (
    <div className="section-header">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <span className="module-icon" data-tone={tone}>
            <Icon size={20} />
          </span>
        )}
        <h2 className="section-title">{title}</h2>
      </div>
      {to && (
        <Link className="text-link" to={to}>
          {linkLabel}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}
