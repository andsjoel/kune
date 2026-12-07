import { Link, useParams } from 'react-router'
import { Package } from 'lucide-react'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { SectionHeader } from '@/components/common/PageHeader'
import { HouseGate, type HouseActions } from '@/features/households/HouseGate'
import {
  resourceInfo,
  type HouseholdResource,
} from '@/features/households/household-schema'
import {
  currentMember,
  newId,
  put,
  requireAdmin,
  validateTargets,
} from '@/features/households/household-service'
import { memberOptions } from '@/features/members/MembersPage'

const categories = {
  kitchen: 'Cozinha',
  laundry: 'Lavanderia',
  tools: 'Ferramentas',
  technology: 'Tecnologia',
  transport: 'Transporte',
  other: 'Outros',
}
const ownership = {
  member: 'De um morador',
  family: 'De um núcleo familiar',
  house: 'Da comunidade',
  property: 'Do imóvel',
  unknown: 'Não informada',
}
const sharing = {
  personal: 'Uso pessoal',
  family: 'Uso familiar',
  shared: 'Uso coletivo',
  approval: 'Mediante autorização',
  restricted: 'Uso restrito',
}
const conditions = {
  working: 'Em funcionamento',
  maintenance: 'Em manutenção',
  inactive: 'Inativo',
}

function ResourceEditor({
  house,
  update,
  resource,
}: HouseActions & { resource?: HouseholdResource }) {
  const people = memberOptions(house)
  const families = house.families
    .filter((f) => !f.archived)
    .map(({ id, name }) => ({ value: id, label: name }))
  const selectable = [{ value: '', label: 'Selecione' }, ...people, ...families]
  const areas = [
    { value: '', label: 'Sem ambiente' },
    ...house.areas
      .filter((a) => !a.archived || a.id === resource?.areaId)
      .map(({ id, name }) => ({ value: id, label: name })),
  ]
  return (
    <SetupEditor
      title={resource ? 'Editar recurso' : 'Cadastrar recurso'}
      schema={resourceInfo}
      fields={[
        field('name', 'Nome do recurso'),
        field('category', 'Categoria', 'select', options(categories)),
        field('description', 'Descrição', 'textarea'),
        field('photo', 'URL da foto', 'url'),
        field('areaId', 'Ambiente', 'select', areas),
        field('ownership', 'Propriedade', 'select', options(ownership)),
        {
          ...field('ownerId', 'Proprietário', 'select', selectable),
          when: (v) => v.ownership === 'member' || v.ownership === 'family',
        },
        field('sharing', 'Compartilhamento', 'select', options(sharing)),
        {
          ...field('allowed', 'Moradores autorizados', 'multi', people),
          when: (v) => v.sharing === 'restricted',
        },
        field(
          'condition',
          'Estado de funcionamento',
          'select',
          options(conditions),
        ),
        field('bookable', 'Permitir reserva futura', 'check'),
      ]}
      defaults={
        resource
          ? resourceInfo.parse(resource)
          : {
              name: '',
              category: 'other',
              description: '',
              photo: '',
              areaId: '',
              ownership: 'unknown',
              ownerId: '',
              sharing: 'personal',
              allowed: [],
              condition: 'working',
              bookable: false,
            }
      }
      onSave={(data) =>
        update((next) => {
          const actor = currentMember(next)
          const original = next.resources.find((r) => r.id === resource?.id)
          const owns =
            original &&
            ((original.ownership === 'member' &&
              original.ownerId === actor.id) ||
              (original.ownership === 'family' &&
                next.families.some(
                  (f) =>
                    f.id === original.ownerId && f.leaders.includes(actor.id),
                )))
          if (!owns) requireAdmin(next)
          if (data.areaId) validateTargets(next, [data.areaId], 'areas')
          const ownerId = ['member', 'family'].includes(data.ownership)
            ? data.ownerId
            : ''
          if (data.ownership === 'member' || data.ownership === 'family')
            validateTargets(
              next,
              [ownerId],
              data.ownership === 'member' ? 'members' : 'families',
            )
          if (data.sharing === 'restricted')
            validateTargets(next, data.allowed, 'members')
          put(next.resources, {
            ...data,
            ownerId,
            allowed: data.sharing === 'restricted' ? data.allowed : [],
            id: resource?.id ?? newId(),
            householdId: next.id,
          })
        })
      }
    />
  )
}
export function ResourcesPage() {
  const { resourceId } = useParams()
  return (
    <HouseGate
      title="Recursos compartilhados"
      description="Combine como os equipamentos podem ser usados e registre a quem pertencem."
    >
      {(props) => {
        const { house } = props
        const selected = house.resources.find(({ id }) => id === resourceId)
        if (resourceId && !selected)
          return <p role="status">Recurso não encontrado.</p>
        const resources = selected ? [selected] : house.resources
        return (
          <>
            {selected ? (
              <Link className="text-link" to="/house/resources">
                Todos os recursos
              </Link>
            ) : (
              <ResourceEditor {...props} />
            )}
            {!resources.length && (
              <p className="muted mt-4">
                Cadastre o primeiro recurso de uso pessoal ou compartilhado.
              </p>
            )}
            <div className="module-grid mt-4">
              {resources.map((r) => {
                const owner = (
                  r.ownership === 'family' ? house.families : house.members
                ).find(({ id }) => id === r.ownerId)?.name
                return (
                  <section className="card" key={r.id}>
                    {r.photo && (
                      <img src={r.photo} alt="" className="setup-cover" />
                    )}
                    <SectionHeader
                      title={r.name}
                      icon={Package}
                      tone="yellow"
                    />
                    <p className="muted mb-2">
                      {categories[r.category]} · {conditions[r.condition]}
                      {r.bookable && ' · Reserva futura'}
                    </p>
                    <p className="mb-2">
                      {sharing[r.sharing]} · {owner || ownership[r.ownership]}
                    </p>
                    {r.description && <p className="mb-2">{r.description}</p>}
                    {r.areaId && (
                      <Link
                        className="text-link mr-4"
                        to={'/house/areas/' + r.areaId}
                      >
                        {house.areas.find(({ id }) => id === r.areaId)?.name}
                      </Link>
                    )}
                    {selected ? (
                      <ResourceEditor {...props} resource={r} />
                    ) : (
                      <Link
                        className="text-link"
                        to={'/house/resources/' + r.id}
                      >
                        Ver e editar {r.name}
                      </Link>
                    )}
                  </section>
                )
              })}
            </div>
          </>
        )
      }}
    </HouseGate>
  )
}
