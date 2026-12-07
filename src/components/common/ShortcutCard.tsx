import { ArrowRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

export function ShortcutCard({
  to,
  title,
  description,
  icon: Icon,
  tone = 'green',
  layout = 'tile',
}: {
  to: string
  title: string
  description?: string
  icon: LucideIcon
  tone?: string
  layout?: 'tile' | 'row'
}) {
  const Arrow = layout === 'row' ? ArrowRight : ArrowUpRight
  return (
    <Link
      className="shortcut-card card"
      data-layout={layout}
      data-tone={tone}
      to={to}
    >
      <span className="module-icon">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="shortcut-copy">
        <strong>{title}</strong>
        {description && <span className="muted">{description}</span>}
      </span>
      <Arrow className="shortcut-arrow" size={17} aria-hidden="true" />
    </Link>
  )
}
