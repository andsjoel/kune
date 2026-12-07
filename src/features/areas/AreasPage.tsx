import { Select } from '@/components/ui/Select'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { z } from 'zod'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { SectionHeader } from '@/components/common/PageHeader'
import { LoadingState } from '@/components/feedback/States'
import { useAuth } from '@/features/auth/auth-context'
import { useSetup } from '@/features/onboarding/use-setup'
import { HouseGate, type HouseActions } from '@/features/households/HouseGate'
import type { HouseholdSetup } from '@/features/households/household-schema'
import {
  areaOccupancy,
  effectiveArea,
  newId,
  saveArea,
} from '@/features/households/household-service'
import { memberOptions } from '@/features/members/MembersPage'
import { OccupancyEditor } from '@/features/occupancy/OccupancyEditor'
import {
  occupantNames,
  requestLabels,
} from '@/features/occupancy/OccupancyPage'
import { areaSchema, type HouseholdArea } from './area-schema'
import { DirectoryAreas } from './DirectoryAreas'
import {
  areaCatalog,
  areaChoices,
  accessChoices,
  accessLabels,
  occupancyLabels,
  reservationLabels,
  stateLabels,
} from './area-catalog'

const editorSchema = areaSchema.extend({
  bathroom: z.string(),
  bathroomName: z.string().trim().max(100),
})
const blank = {
  type: 'bedroom',
  name: '',
  description: '',
  photo: '',
  floor: '',
  size: '',
  capacity: '',
  features: [],
  access: 'shared',
  allowed: [],
  maintenance: [],
  occupancy: 'none',
  reservation: 'none',
  parentId: '',
  inherit: false,
  state: 'undefined',
  archived: false,
  bathroom: '',
  bathroomName: '',
} satisfies Record<string, string | string[] | boolean>
function AreaEditor({
  house,
  update,
  area,
}: { area?: HouseholdArea } & HouseActions) {
  const people = memberOptions(house)
  const parents = house.areas.filter((a) => !a.archived && a.id !== area?.id)
  const bathrooms = parents.filter((a) => a.type === 'bathroom' && !a.parentId)
  const features = Object.entries(areaCatalog).flatMap(([type, item]) =>
    item.features
      ? [
          {
            name: 'features',
            label: 'Características',
            type: 'multi' as const,
            choices: options(item.features),
            when: (v: Record<string, unknown>) => v.type === type,
          },
        ]
      : [],
  )
  return (
    <SetupEditor
      title={area ? 'Editar ambiente' : 'Cadastrar ambiente'}
      schema={editorSchema}
      defaults={
        area
          ? { ...areaSchema.parse(area), bathroom: '', bathroomName: '' }
          : blank
      }
      fields={[
        field('type', 'Tipo de ambiente', 'select', areaChoices),
        field('name', 'Nome do ambiente'),
        field('description', 'Descrição', 'textarea'),
        field('photo', 'URL da foto', 'url'),
        field('floor', 'Pavimento ou localização'),
        field('size', 'Área aproximada (m²)'),
        field('capacity', 'Capacidade'),
        ...features.map((f, index) => ({
          ...f,
          name: 'features',
          hint: index === 0 ? 'Opcional' : undefined,
        })),
        field('access', 'Tipo de acesso', 'select', accessChoices),
        {
          ...field('allowed', 'Acesso autorizado', 'multi', people),
          when: (v) => v.access === 'restricted',
        },
        field('maintenance', 'Responsáveis pela manutenção', 'multi', people),
        field(
          'occupancy',
          'Política de ocupação',
          'select',
          options(occupancyLabels),
        ),
        field(
          'state',
          'Disponibilidade para ocupação',
          'select',
          options(stateLabels),
        ),
        field(
          'reservation',
          'Política de reservas',
          'select',
          options(reservationLabels),
        ),
        field('parentId', 'Ambiente superior', 'select', [
          { value: '', label: 'Nenhum' },
          ...parents.map(({ id, name }) => ({ value: id, label: name })),
        ]),
        {
          ...field(
            'inherit',
            'Herdar acesso e ocupação do ambiente superior',
            'check',
          ),
          when: (v) => !!v.parentId,
        },
        {
          ...field('bathroom', 'Banheiro privativo vinculado', 'select', [
            { value: '', label: 'Nenhuma alteração' },
            { value: 'new', label: 'Criar banheiro privativo' },
            ...bathrooms.map(({ id, name }) => ({
              value: id,
              label: 'Vincular ' + name,
            })),
          ]),
          when: (v) => v.type === 'bedroom' || v.type === 'guest',
        },
        {
          ...field('bathroomName', 'Nome do novo banheiro'),
          when: (v) => v.bathroom === 'new',
        },
        field('archived', 'Arquivar ambiente', 'check'),
      ]}
      onSave={({ bathroom, bathroomName, ...data }) =>
        update((next) =>
          saveArea(
            next,
            area?.id ?? newId(),
            {
              ...data,
              features: data.features.filter((key) =>
                Object.hasOwn(areaCatalog[data.type].features ?? {}, key),
              ),
            },
            bathroom,
            bathroomName,
          ),
        )
      }
    />
  )
}

function areaStatus(house: HouseholdSetup, area: HouseholdArea) {
  return area.archived
    ? 'Arquivado'
    : areaOccupancy(house, area)
      ? 'Ocupada'
      : stateLabels[effectiveArea(house, area).state]
}
function AreaCard({
  house,
  area,
}: {
  house: HouseholdSetup
  area: HouseholdArea
}) {
  const item = areaCatalog[area.type]
  const occupancy = areaOccupancy(house, area)
  const policy = effectiveArea(house, area)
  const linked = house.areas.filter(
    (a) => a.parentId === area.id && !a.archived,
  ).length
  return (
    <article className="card">
      <SectionHeader title={area.name} icon={item.icon} tone="green" />
      <p className="muted text-sm mb-2">
        {item.label}
        {area.floor && ' · ' + area.floor}
      </p>
      <div className="flex gap-2 flex-wrap">
        <span className="badge" data-tone="green">
          {accessLabels[policy.access]}
        </span>
        <span className="badge" data-tone="neutral">
          {areaStatus(house, area)}
        </span>
      </div>
      {occupancy && (
        <p className="muted mt-2">
          {occupantNames(house, occupancy.kind, occupancy.targets)}
        </p>
      )}
      {linked > 0 && <p className="muted mt-2">{linked} vinculados</p>}
      <Link className="text-link" to={'/house/areas/' + area.id}>
        Ver {area.name}
      </Link>
    </article>
  )
}
function AreaDetails({
  house,
  area,
  update,
}: HouseActions & { area: HouseholdArea }) {
  const policy = effectiveArea(house, area)
  const occupancy = areaOccupancy(house, area)
  const parent = house.areas.find((a) => a.id === area.parentId)
  const links = house.areas.filter((a) => a.parentId === area.id)
  const requests = house.requests.filter((r) => r.areaId === area.id)
  return (
    <>
      <Link className="text-link" to="/house/areas">
        Todos os ambientes
      </Link>
      <div className="module-grid">
        <section className="card">
          {area.photo && (
            <img className="setup-cover" src={area.photo} alt="" />
          )}
          <SectionHeader
            title={area.name}
            icon={areaCatalog[area.type].icon}
            tone="green"
          />
          <p className="muted">
            {areaCatalog[area.type].label} · {areaStatus(house, area)}
          </p>
          {area.description && <p className="my-3">{area.description}</p>}
          <p className="my-3">
            {[
              area.floor,
              area.size && area.size + ' m²',
              area.capacity && 'Capacidade ' + area.capacity,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {area.features.length > 0 && (
            <p className="my-3">
              {area.features
                .map((id) => areaCatalog[area.type].features?.[id])
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <p>
            {accessLabels[policy.access]} · {occupancyLabels[policy.occupancy]}
          </p>
          {policy.access === 'restricted' && (
            <p className="muted">
              Acesso:{' '}
              {occupantNames(house, 'group', policy.allowed) || 'A definir'}
            </p>
          )}
          {area.maintenance.length > 0 && (
            <p className="muted">
              Manutenção: {occupantNames(house, 'group', area.maintenance)}
            </p>
          )}
          <p className="muted mb-3">{reservationLabels[area.reservation]}</p>
          {parent && (
            <p className="mb-3">
              {area.inherit ? 'Herda acesso e ocupação de ' : 'Vinculado a '}
              <Link className="underline" to={'/house/areas/' + parent.id}>
                {parent.name}
              </Link>
            </p>
          )}
          <AreaEditor house={house} update={update} area={area} />
        </section>
        <section className="card">
          <SectionHeader title="Uso do espaço" />
          <p className="mb-3">
            {occupancy
              ? 'Ocupação: ' +
                occupantNames(house, occupancy.kind, occupancy.targets)
              : 'Sem ocupação atual.'}
          </p>
          {!area.archived &&
            policy.id === area.id &&
            policy.state !== 'unavailable' && (
              <div className="flex gap-2 flex-wrap mb-3">
                {policy.state === 'available' && !occupancy && (
                  <OccupancyEditor
                    house={house}
                    update={update}
                    area={area}
                    request
                  />
                )}
                <OccupancyEditor house={house} update={update} area={area} />
              </div>
            )}
          <h3 className="card-title">Ambientes vinculados</h3>
          {links.length ? (
            <ul>
              {links.map((a) => (
                <li key={a.id}>
                  <Link className="text-link" to={'/house/areas/' + a.id}>
                    {a.name}
                    {a.archived ? ' (arquivado)' : ''}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mb-3">Sem ambientes vinculados.</p>
          )}
          <h3 className="card-title">Recursos e combinados</h3>
          <ul>
            {house.resources
              .filter((r) => r.areaId === area.id)
              .map((r) => (
                <li key={r.id}>
                  <Link className="text-link" to={'/house/resources/' + r.id}>
                    {r.name}
                  </Link>
                </li>
              ))}
            {house.agreements
              .filter((a) => a.areas.includes(area.id))
              .map((a) => (
                <li key={a.id}>
                  <Link className="text-link" to={'/house/agreements/' + a.id}>
                    {a.title}
                  </Link>
                </li>
              ))}
          </ul>
          {!house.resources.some((r) => r.areaId === area.id) &&
            !house.agreements.some((a) => a.areas.includes(area.id)) && (
              <p className="muted mb-3">
                Nenhum recurso ou combinado vinculado.
              </p>
            )}
          <h3 className="card-title">Solicitações</h3>
          {requests.length ? (
            <Link className="text-link" to="/house/occupancy/requests">
              {requests.map((r) => requestLabels[r.status]).join(' · ')}
            </Link>
          ) : (
            <p className="muted">Nenhuma solicitação registrada.</p>
          )}
        </section>
      </div>
    </>
  )
}
function AreaList({ house, update }: HouseActions) {
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [floor, setFloor] = useState('')
  const [access, setAccess] = useState('')
  const [status, setStatus] = useState('')
  const [policy, setPolicy] = useState('')
  const [group, setGroup] = useState('')
  const [view, setView] = useState('cards')
  const floors = [...new Set(house.areas.map((a) => a.floor).filter(Boolean))]
  const visible = house.areas.filter((a) => {
    const usage = effectiveArea(house, a)
    return (
      a.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) &&
      (!type || a.type === type) &&
      (!floor || a.floor === floor) &&
      (!access || usage.access === access) &&
      (!policy || usage.occupancy === policy) &&
      (!status || areaStatus(house, a) === status)
    )
  })
  const groups = visible.reduce((map, a) => {
    const key =
      group === 'floor'
        ? a.floor || 'Sem pavimento'
        : group === 'category'
          ? areaCatalog[a.type].category
          : ''
    map.set(key, [...(map.get(key) ?? []), a])
    return map
  }, new Map<string, HouseholdArea[]>())
  const filters = [
    ['Tipo', type, setType, areaChoices],
    [
      'Pavimento',
      floor,
      setFloor,
      floors.map((value) => ({ value, label: value })),
    ],
    ['Acesso', access, setAccess, accessChoices],
    ['Política de ocupação', policy, setPolicy, options(occupancyLabels)],
    [
      'Disponibilidade',
      status,
      setStatus,
      [
        'Não definida',
        'Disponível',
        'Indisponível',
        'Ocupada',
        'Arquivado',
      ].map((value) => ({ value, label: value })),
    ],
    [
      'Agrupar',
      group,
      setGroup,
      options({ floor: 'Por pavimento', category: 'Por categoria' }),
    ],
  ] as const
  return (
    <>
      <AreaEditor house={house} update={update} />
      <div className="card setup-filters my-4">
        <label>
          Buscar ambiente
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        {filters.map(([label, value, set, choices]) => (
          <label key={label}>
            {label}
            <Select
              value={value}
              onValueChange={set}
              options={[{ value: '', label: 'Todos' }, ...choices]}
            />
          </label>
        ))}
        <label>
          Visualização
          <Select
            value={view}
            onValueChange={setView}
            options={[
              { value: 'cards', label: 'Cards' },
              { value: 'list', label: 'Lista compacta' },
            ]}
          />
        </label>
      </div>
      {!visible.length && (
        <p className="muted">
          Nenhum ambiente corresponde à busca. Cadastre um espaço para começar.
        </p>
      )}
      {[...groups].map(([label, areas]) => (
        <section key={label} className="mb-5">
          {label && <h2 className="section-title mb-3">{label}</h2>}
          {view === 'cards' ? (
            <div className="module-grid">
              {areas.map((area) => (
                <AreaCard key={area.id} house={house} area={area} />
              ))}
            </div>
          ) : (
            <ul className="card divided-list">
              {areas.map((a) => (
                <li className="flex-wrap" key={a.id}>
                  <Link className="text-link" to={'/house/areas/' + a.id}>
                    {a.name}
                  </Link>
                  <span className="muted">
                    {areaStatus(house, a)} ·{' '}
                    {accessLabels[effectiveArea(house, a).access]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
export function AreasPage() {
  const { areaId } = useParams()
  const { user } = useAuth()
  const { query } = useSetup()
  if (user && areaId && query.isPending) return <LoadingState />
  const localAreas = query.data?.house?.areas ?? []
  if (user && !localAreas.some((area) => area.id === areaId))
    return (
      <DirectoryAreas
        localAreas={localAreas.filter((area) => !area.archived)}
      />
    )
  return <LocalAreasPage />
}

function LocalAreasPage() {
  const { areaId } = useParams()
  return (
    <HouseGate title={areaId ? 'Detalhes do ambiente' : 'Ambientes'}>
      {(props) => {
        const area = props.house.areas.find(({ id }) => id === areaId)
        return areaId ? (
          area ? (
            <AreaDetails key={area.id} {...props} area={area} />
          ) : (
            <p role="status">Ambiente não encontrado.</p>
          )
        ) : (
          <AreaList {...props} />
        )
      }}
    </HouseGate>
  )
}
