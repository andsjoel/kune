import type { ReactNode } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { useSetup } from '@/features/onboarding/use-setup'
import type { SetupChange } from '@/features/onboarding/setup-repository'
import type { HouseholdSetup } from './household-schema'
import { requireHouse } from './household-service'

export type HouseActions = {
  house: HouseholdSetup
  update: (change: (house: HouseholdSetup) => void) => Promise<unknown>
}
export function HouseGate({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: (actions: HouseActions) => ReactNode
}) {
  const { query, save } = useSetup()
  const house = query.data?.house
  function update(change: (house: HouseholdSetup) => void) {
    const commit: SetupChange = (state) => {
      if (!house) throw new Error('Casa indisponível.')
      change(requireHouse(state, house.id))
    }
    return save(commit)
  }
  return (
    <>
      <PageHeader title={title} description={description} backTo="/house" />
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState onRetry={query.refetch} />
      ) : !house ? (
        <section className="card">
          <p className="muted">Casa indisponível.</p>
        </section>
      ) : (
        children({ house, update })
      )}
    </>
  )
}
