import { type PropsWithChildren } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/Button'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { useSetup } from './use-setup'

export function LegacyModule({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  const { query } = useSetup()
  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  if (query.data.demo) return children
  return (
    <>
      <PageHeader
        title={title}
        description="Este módulo está disponível com dados de exemplo na demonstração."
      />
      <section className="card">
        <p className="muted mb-3">
          {title === 'Rotinas'
            ? 'Nenhuma rotina configurada. Organize primeiro pessoas, ambientes e combinados da casa.'
            : 'Sua casa ainda não possui dados neste módulo.'}
        </p>
        <Button asChild variant="outline">
          <Link to="/onboarding">Ver configuração</Link>
        </Button>
      </section>
    </>
  )
}
