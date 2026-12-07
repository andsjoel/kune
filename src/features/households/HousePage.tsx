import { useLocation } from 'react-router'
import { DoorOpen, House, UsersRound } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { HOUSE } from '@/config/house'
import { formatCep } from '@/lib/brazilian-formats'
import { useSetup } from '@/features/onboarding/use-setup'
import { ResidentAvatarsDialog } from '@/features/members/ResidentAvatars'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { HouseDetailsForm } from './HouseDetailsForm'
import { requireAdmin, requireHouse } from './household-service'

const management = [
  { to: '/house/edit', title: 'Informações gerais', icon: House },
  {
    to: '/house/members',
    title: 'Moradores',
    icon: UsersRound,
    tone: 'purple',
  },
  { to: '/house/areas', title: 'Ambientes', icon: DoorOpen },
]

export function HousePage() {
  const { query, save } = useSetup()
  const directory = useHouseDirectory()
  const edit = useLocation().pathname === '/house/edit'
  const activeQuery = directory.user ? directory.query : query
  if (activeQuery.isPending) return <LoadingState />
  if (activeQuery.isError)
    return <ErrorState onRetry={() => void activeQuery.refetch()} />

  const remote = directory.query.data
  const local = directory.user ? undefined : query.data?.house
  const details = remote?.house ?? {
    name: local?.name ?? HOUSE.name,
    zip: local?.zip ?? '',
    address: local?.address ?? '',
    district: local?.district ?? '',
    started: local?.started ?? '',
  }
  const residents =
    remote?.members ??
    local?.members
      .filter((member) => member.status !== 'inactive')
      .map(({ id, name }) => ({ id, name, avatar: '' })) ??
    []
  return (
    <>
      <PageHeader
        title={edit ? 'Informações gerais' : 'Nossa casa'}
        backTo={edit ? '/house' : undefined}
      />
      {edit ? (
        <HouseDetailsForm
          key={local?.id ?? directory.user?.uid}
          details={details}
          onSave={
            remote?.admin
              ? (data) => directory.mutate({ action: 'house', data })
              : local
                ? (data) =>
                    save((state) => {
                      const house = requireHouse(state, local.id)
                      requireAdmin(house)
                      Object.assign(house, data)
                    })
                : undefined
          }
        />
      ) : (
        <div className="profile-links">
          <section className="card house-summary">
            <SectionHeader title={details.name} icon={House} tone="green" />
            {(details.zip || details.address) && (
              <div className="muted">
                {details.zip && <p>CEP {formatCep(details.zip)}</p>}
                {details.address && <p>{details.address}</p>}
              </div>
            )}
            {!!residents.length && (
              <ResidentAvatarsDialog members={residents} />
            )}
          </section>
          <nav className="profile-links" aria-label="Gerenciar a casa">
            {management.map((item) => (
              <ShortcutCard key={item.to} layout="row" {...item} />
            ))}
          </nav>
        </div>
      )}
    </>
  )
}
