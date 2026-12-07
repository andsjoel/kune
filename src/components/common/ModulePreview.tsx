import { PageHeader } from './PageHeader'
import { EmptyState } from '@/components/feedback/States'

export function ModulePreview({
  title,
  description,
  emptyTitle,
  emptyDescription,
}: {
  title: string
  description: string
  emptyTitle: string
  emptyDescription: string
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <section className="card">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </section>
    </>
  )
}
