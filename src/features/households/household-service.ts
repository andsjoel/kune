import { z } from 'zod'
import { LOCAL_USER, type Setup } from '@/features/onboarding/setup-repository'
import { areaSchema, type HouseholdArea } from '@/features/areas/area-schema'
import {
  houseInfo,
  assignmentInfo,
  type HouseholdSetup,
} from './household-schema'

export function put<T extends { id: string }>(rows: T[], row: T) {
  const index = rows.findIndex((existing) => existing.id === row.id)
  if (index < 0) rows.push(row)
  else rows[index] = row
}
export const newId = () => crypto.randomUUID()
export function requireHouse(state: Setup, expectedId: string) {
  if (!state.house || state.house.id !== expectedId)
    throw new Error('Casa indisponível.')
  return state.house
}
export function saveHouse(state: Setup, data: z.infer<typeof houseInfo>) {
  if (state.house) Object.assign(state.house, data)
  else {
    const id = newId()
    state.house = {
      ...data,
      id,
      members: [
        {
          id: newId(),
          householdId: id,
          userId: LOCAL_USER,
          name:
            state.profile.personal?.preferred ||
            state.profile.personal?.name ||
            'Você',
          kind: 'adult',
          role: 'owner',
          familyId: '',
          status: 'active',
          joined: '',
          left: '',
        },
      ],
      families: [],
      areas: [],
      requests: [],
      occupancies: [],
      resources: [],
      agreements: [],
      skipped: [],
    }
  }
  return state.house
}

export function currentMember(house: HouseholdSetup) {
  const member = house.members.find(
    (m) => m.userId === LOCAL_USER && m.status === 'active',
  )
  if (!member) throw new Error('Vínculo ativo indisponível.')
  return member
}

export function requireAdmin(house: HouseholdSetup) {
  const member = currentMember(house)
  if (!['owner', 'admin'].includes(member.role))
    throw new Error('Ação administrativa na demonstração.')
  return member
}

export function validateTargets(
  house: HouseholdSetup,
  ids: string[],
  collection: 'members' | 'families' | 'areas' | 'resources',
) {
  if (
    ids.some(
      (id) =>
        !house[collection].some(
          (item) => item.id === id && item.householdId === house.id,
        ),
    )
  ) {
    throw new Error('Selecione apenas registros da casa atual.')
  }
}

type AreaInput = z.infer<typeof areaSchema>
export function effectiveArea(
  house: HouseholdSetup,
  area: HouseholdArea,
): HouseholdArea {
  let current = area
  const visited = new Set<string>()
  while (current.inherit && current.parentId && !visited.has(current.id)) {
    visited.add(current.id)
    const parent = house.areas.find(
      (item) => item.id === current.parentId && item.householdId === house.id,
    )
    if (!parent) break
    current = parent
  }
  return current
}
export function saveArea(
  house: HouseholdSetup,
  id: string,
  data: AreaInput,
  bathroom: string,
  bathroomName: string,
) {
  requireAdmin(house)
  validateTargets(house, [...data.allowed, ...data.maintenance], 'members')
  const next: HouseholdArea = {
    ...data,
    id,
    householdId: house.id,
    inherit: !!data.parentId && data.inherit,
  }
  const proposed = house.areas.slice()
  const old = proposed.find((area) => area.id === id)
  put(proposed, next)
  if (bathroom) {
    if (!['bedroom', 'guest'].includes(next.type) || next.archived)
      throw new Error('Vincule o banheiro a um quarto ativo.')
    const existing = proposed.find((area) => area.id === bathroom)
    if (
      bathroom === 'new' &&
      proposed.some(
        (area) =>
          area.parentId === id &&
          area.type === 'bathroom' &&
          area.inherit &&
          !area.archived,
      )
    ) {
      throw new Error('Este quarto já tem um banheiro privativo vinculado.')
    }
    if (
      bathroom !== 'new' &&
      (!existing ||
        existing.type !== 'bathroom' ||
        existing.archived ||
        (existing.parentId && existing.parentId !== id))
    )
      throw new Error('Escolha um banheiro compatível.')
    put(
      proposed,
      existing
        ? { ...existing, parentId: id, inherit: true }
        : {
            id: newId(),
            householdId: house.id,
            type: 'bathroom',
            name: bathroomName.trim() || 'Banheiro de ' + next.name,
            description: '',
            photo: '',
            floor: next.floor,
            features: [],
            size: '',
            capacity: '',
            access: 'private',
            occupancy: 'none',
            reservation: 'none',
            parentId: id,
            inherit: true,
            state: 'undefined',
            archived: false,
            allowed: [],
            maintenance: [],
          },
    )
  }
  const trial = { ...house, areas: proposed }
  for (const area of proposed) {
    const visited = new Set([area.id])
    let parentId = area.parentId
    while (parentId) {
      if (visited.has(parentId))
        throw new Error('O vínculo criaria um ciclo entre ambientes.')
      visited.add(parentId)
      const parent = proposed.find(
        (item) => item.id === parentId && item.householdId === house.id,
      )
      if (!parent || (parent.archived && !area.archived))
        throw new Error(
          'Desvincule ou arquive os ambientes filhos antes de arquivar o ambiente superior.',
        )
      parentId = parent.parentId
    }
    const hasOccupancy = house.occupancies.some(
      (item) => item.areaId === area.id && !item.endedAt,
    )
    if (
      hasOccupancy &&
      (area.archived ||
        effectiveArea(trial, area).id !== area.id ||
        (old?.id === area.id && old.occupancy !== area.occupancy))
    )
      throw new Error(
        'Encerre a ocupação antes de alterar essa política ou arquivar.',
      )
  }
  house.areas = proposed
}

export function areaOccupancy(house: HouseholdSetup, area: HouseholdArea) {
  const root = effectiveArea(house, area)
  const now = new Intl.DateTimeFormat('sv-SE', {
    timeZone: house.timezone,
    dateStyle: 'short',
  }).format(new Date())
  return house.occupancies.find(
    (item) =>
      item.areaId === root.id &&
      !item.endedAt &&
      item.start <= now &&
      (!item.end || item.end >= now),
  )
}
type Assignment = z.infer<typeof assignmentInfo>
function validateAssignment(
  house: HouseholdSetup,
  areaId: string,
  data: Assignment,
) {
  const area = house.areas.find(
    (item) =>
      item.id === areaId && item.householdId === house.id && !item.archived,
  )
  if (
    !area ||
    effectiveArea(house, area).id !== areaId ||
    area.state === 'unavailable' ||
    area.occupancy !== data.kind
  )
    throw new Error('A política atual não admite essa ocupação.')
  if (data.kind !== 'group' && data.targets.length !== 1)
    throw new Error('Selecione apenas um ocupante.')
  const list =
    data.kind === 'family'
      ? house.families.filter((f) => !f.archived)
      : house.members.filter((m) => m.status === 'active')
  if (
    data.targets.some(
      (id) =>
        !list.some((item) => item.id === id && item.householdId === house.id),
    )
  )
    throw new Error('Selecione ocupantes ativos da casa.')
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: house.timezone,
    dateStyle: 'short',
  }).format(new Date())
  const start = data.start || today
  if (data.end && data.end < start)
    throw new Error('A data final precede o início.')
  if (
    house.occupancies.some(
      (item) =>
        item.areaId === areaId &&
        !item.endedAt &&
        (!data.end || item.start <= data.end) &&
        (!item.end || start <= item.end),
    )
  )
    throw new Error('Já existe uma ocupação conflitante no período.')
  return { area, start }
}
export function requestOccupancy(
  house: HouseholdSetup,
  areaId: string,
  data: Assignment,
) {
  const member = currentMember(house)
  const { area } = validateAssignment(house, areaId, data)
  if (area.state !== 'available')
    throw new Error('Este ambiente não está disponível para solicitações.')
  if (
    data.kind === 'family'
      ? data.targets[0] !== member.familyId
      : !data.targets.includes(member.id)
  )
    throw new Error('Solicite para você ou para seu núcleo.')
  house.requests.push({
    ...data,
    id: newId(),
    householdId: house.id,
    areaId,
    requesterId: member.id,
    createdAt: new Date().toISOString(),
    status: 'pending',
  })
}
export function assignOccupancy(
  house: HouseholdSetup,
  areaId: string,
  data: Assignment,
) {
  const admin = requireAdmin(house)
  const { start } = validateAssignment(house, areaId, data)
  house.occupancies.push({
    ...data,
    start,
    id: newId(),
    householdId: house.id,
    areaId,
    actorId: admin.id,
    startedAt: new Date().toISOString(),
  })
}
export function decideRequest(
  house: HouseholdSetup,
  id: string,
  action: 'approved' | 'rejected' | 'cancelled',
  note = '',
) {
  const member =
    action === 'cancelled' ? currentMember(house) : requireAdmin(house)
  const request = house.requests.find((item) => item.id === id)
  if (
    !request ||
    request.status !== 'pending' ||
    (action === 'cancelled' && member.id !== request.requesterId)
  )
    throw new Error('Solicitação indisponível para essa ação.')
  if (action === 'approved') {
    const requester = house.members.find(
      (item) =>
        item.id === request.requesterId &&
        item.householdId === house.id &&
        item.status === 'active',
    )
    if (
      !requester ||
      (request.kind === 'family' &&
        !request.targets.includes(requester.familyId))
    ) {
      throw new Error('O vínculo do solicitante mudou desde o envio.')
    }
    const { area } = validateAssignment(house, request.areaId, request)
    if (area.state !== 'available')
      throw new Error('O ambiente deixou de aceitar solicitações.')
    assignOccupancy(house, request.areaId, assignmentInfo.parse(request))
  }
  Object.assign(request, {
    status: action,
    decidedBy: member.id,
    decidedAt: new Date().toISOString(),
    decisionNote: note,
  })
}
