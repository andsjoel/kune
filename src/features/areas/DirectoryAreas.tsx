import {
  BedDouble,
  Bath,
  CookingPot,
  DoorOpen,
  Flower2,
  Car,
  LampDesk,
  Pencil,
  Plus,
  Sofa,
  WashingMachine,
} from 'lucide-react'
import { useRef } from 'react'
import { Navigate, useParams } from 'react-router'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { PageHeader } from '@/components/common/PageHeader'
import { RemoveButton } from '@/components/common/RemoveButton'
import {
  SetupEditor,
  field,
  options,
  type Field,
} from '@/components/common/SetupEditor'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { ResidentAvatarStack } from '@/features/members/ResidentAvatars'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { areaCatalog } from './area-catalog'
import type { HouseholdArea } from './area-schema'
import {
  sharedAreaDraft,
  sharedAreaTypes,
  type SharedAreaDraft,
} from './shared-area-schema'

const base = '/house/areas'
const accessLabels = { shared: 'Coletivo', private: 'Privativo' }
const catalog = {
  bedroom: { label: 'Quarto', icon: BedDouble },
  suite: { label: 'Suíte', icon: BedDouble },
  bathroom: { label: 'Banheiro', icon: Bath },
  living: { label: 'Sala', icon: Sofa },
  kitchen: { label: 'Cozinha', icon: CookingPot },
  laundry: { label: 'Área de serviço', icon: WashingMachine },
  office: { label: 'Escritório', icon: LampDesk },
  garage: { label: 'Garagem', icon: Car },
  outdoors: { label: 'Área externa', icon: Flower2 },
  custom: { label: 'Outro ambiente', icon: DoorOpen },
}

export function DirectoryAreas({
  localAreas,
}: {
  localAreas: HouseholdArea[]
}) {
  const { areaId } = useParams()
  const { query, mutate } = useHouseDirectory()
  const addArea = useRef<HTMLButtonElement>(null)
  if (areaId) return <Navigate to={base} replace />
  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  const { areas, members, admin } = query.data
  const memberIds = members.map(({ id }) => id)
  const fields: Field[] = [
    field('type', 'Tipo de ambiente', 'select', [
      { value: '', label: 'Selecione' },
      ...sharedAreaTypes.map((value) => ({
        value,
        label: catalog[value].label,
      })),
    ]),
    field('name', 'Nome do ambiente'),
    {
      ...field('access', 'Acesso', 'select', options(accessLabels)),
      onSelect: (access, set) =>
        set('responsibleIds', access === 'shared' ? memberIds : []),
    },
    {
      name: 'responsibleIds',
      label: 'Responsáveis',
      type: 'multi',
      appearance: 'cards',
      columns: 4,
      choices: members.map(({ id, name, avatar }) => ({
        value: id,
        label: name,
        leading: <MemberAvatar name={name} src={avatar} decorative />,
      })),
    },
  ]
  const save = (data: SharedAreaDraft, id?: string) =>
    mutate({
      action: 'save-area',
      data: {
        ...data,
        id,
        excludedIds:
          data.access === 'shared'
            ? memberIds.filter(
                (memberId) => !data.responsibleIds.includes(memberId),
              )
            : [],
      },
    })
  return (
    <>
      <PageHeader title="Ambientes" backTo="/house" />
      <div className="profile-links">
        {admin && (
          <SetupEditor
            title="Adicionar ambiente"
            description=""
            fields={fields}
            schema={sharedAreaDraft}
            defaults={{
              type: '',
              name: '',
              access: 'shared',
              responsibleIds: memberIds,
            }}
            trigger={
              <Button ref={addArea}>
                <Plus size={18} aria-hidden="true" /> Adicionar ambiente
              </Button>
            }
            onSave={(data) => save(data)}
          />
        )}
        {areas.map((area) => {
          const { icon: Icon, label } = catalog[area.type]
          const responsible = members.filter(({ id }) =>
            area.responsibleIds.includes(id),
          )
          const content = (
            <>
              <span className="module-icon" data-tone="green">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="resident-label grid gap-1">
                <strong>{area.name}</strong>
                <small className="muted">
                  {area.name.toLocaleLowerCase('pt-BR') !==
                    label.toLocaleLowerCase('pt-BR') && label + ' · '}
                  {accessLabels[area.access]}
                </small>
              </span>
              {admin && (
                <span className="area-card-pencil" aria-hidden="true">
                  <Pencil size={18} />
                </span>
              )}
              <span className="area-card-residents">
                {responsible.length ? (
                  <ResidentAvatarStack members={responsible} />
                ) : (
                  <span className="muted text-sm">Sem responsáveis</span>
                )}
              </span>
            </>
          )
          return (
            <article key={area.id} className="card area-card">
              {admin ? (
                <SetupEditor
                  title="Editar ambiente"
                  description=""
                  fields={fields}
                  schema={sharedAreaDraft}
                  defaults={area}
                  trigger={
                    <button
                      type="button"
                      className="area-card-main"
                      aria-label={'Editar ' + area.name}
                    >
                      {content}
                    </button>
                  }
                  onSave={(data) => save(data, area.id)}
                  leadingAction={
                    <RemoveButton
                      name={area.name}
                      description="O ambiente e sua seleção de responsáveis serão removidos da casa."
                      label="Excluir ambiente"
                      success="Ambiente excluído."
                      remove={() =>
                        mutate({ action: 'remove-area', data: { id: area.id } })
                      }
                      focusAfterRemoval={() => addArea.current?.focus()}
                    />
                  }
                />
              ) : (
                <div className="area-card-main">{content}</div>
              )}
            </article>
          )
        })}
        {localAreas.map((area) => (
          <ShortcutCard
            key={area.id}
            to={base + '/' + area.id}
            title={area.name}
            description={areaCatalog[area.type].label}
            icon={areaCatalog[area.type].icon}
            layout="row"
          />
        ))}
        {!areas.length && !localAreas.length && (
          <p className="muted" role="status">
            Nenhum ambiente cadastrado.
          </p>
        )}
      </div>
    </>
  )
}
