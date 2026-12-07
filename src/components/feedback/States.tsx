import { CircleAlert, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function LoadingState() {
  return (
    <div role="status" className="py-5 space-y-3">
      <span className="sr-only">Carregando…</span>
      <div className="skeleton h-5 w-2/3" />
      <div className="skeleton h-5 w-1/2" />
    </div>
  )
}
export function EmptyState({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <div className="empty-state">
      <span className="module-icon" data-tone="neutral">
        <Inbox size={22} aria-hidden="true" />
      </span>
      <h3 className="font-bold">{title}</h3>
      {description && <p className="muted">{description}</p>}
    </div>
  )
}
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="empty-state" role="alert">
      <span className="module-icon" data-tone="coral">
        <CircleAlert size={22} />
      </span>
      <p>Não foi possível carregar os dados.</p>
      <Button variant="outline" onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  )
}
