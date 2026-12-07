import { areas, families, members } from '@/mocks/fixtures'
import {
  saveHouse,
  currentMember,
  assignOccupancy,
  newId,
} from '@/features/households/household-service'
import type { HouseholdArea } from '@/features/areas/area-schema'
import type { Setup } from './setup-repository'

export function loadDemo(state: Setup) {
  if (state.house)
    throw new Error('Uma casa já está configurada neste navegador.')
  const house = saveHouse(state, {
    name: 'Nossa casa',
    cover: '',
    description: 'Uma comunidade fictícia em Maceió.',
    property: 'house',
    tenure: '',
    country: 'Brasil',
    state: 'AL',
    city: 'Maceió',
    district: '',
    address: '',
    size: '',
    floors: '',
    planned: '',
    started: '',
    timezone: 'America/Maceio',
    status: 'setup',
  })
  state.demo = true
  const owner = currentMember(house)
  Object.assign(owner, { name: 'Marina Lima', familyId: '1' })
  for (const m of members.filter((m) => m.id !== 'marina'))
    house.members.push({
      id: m.id,
      householdId: house.id,
      name: m.name,
      kind: m.role === 'dependent' ? 'dependent' : 'adult',
      role: m.role === 'dependent' ? 'dependent' : 'resident',
      familyId: m.familyUnitId ?? '',
      status: 'active',
      joined: '',
      left: '',
    })
  for (const f of families)
    house.families.push({
      id: f.id,
      householdId: house.id,
      name: 'Núcleo ' + f.name,
      tone: 'green',
      avatar: '',
      description: '',
      leaders: [],
      archived: false,
    })
  const demoArea = (
    id: string,
    name: string,
    type: HouseholdArea['type'],
    extra: Partial<HouseholdArea> = {},
  ): HouseholdArea => ({
    id,
    householdId: house.id,
    name,
    type,
    description: '',
    photo: '',
    floor: 'Térreo',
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
    ...extra,
  })
  for (const a of areas)
    house.areas.push(
      demoArea(
        a.id,
        a.name,
        a.id === 'kitchen'
          ? 'kitchen'
          : a.id === 'laundry'
            ? 'laundry'
            : a.id === 'outdoors'
              ? 'outdoors'
              : 'living',
      ),
    )
  house.areas.push(
    demoArea('suite', 'Quarto da suíte', 'bedroom', {
      access: 'private',
      occupancy: 'family',
      state: 'available',
    }),
    demoArea('suite-bath', 'Banheiro da suíte', 'bathroom', {
      parentId: 'suite',
      inherit: true,
      features: ['shower', 'sink'],
    }),
    demoArea('child-room', 'Segundo quarto', 'bedroom', {
      access: 'private',
      occupancy: 'family',
      state: 'available',
    }),
    demoArea('open-room', 'Quarto disponível', 'bedroom', {
      access: 'private',
      occupancy: 'family',
      state: 'available',
    }),
    demoArea('bath', 'Banheiro social', 'bathroom'),
    demoArea('restricted', 'Banheiro compartilhado', 'bathroom', {
      access: 'restricted',
      allowed: [owner.id, 'rafa'],
    }),
    demoArea('pantry', 'Despensa', 'pantry', { parentId: 'kitchen' }),
    demoArea('office', 'Escritório', 'office', { reservation: 'approval' }),
  )
  for (const id of ['suite', 'child-room'])
    assignOccupancy(house, id, {
      kind: 'family',
      targets: ['1'],
      start: '',
      end: '',
      note: '',
    })
  const now = new Date().toISOString()
  house.requests.push({
    id: newId(),
    householdId: house.id,
    areaId: 'open-room',
    requesterId: 'rafa',
    kind: 'family',
    targets: ['2'],
    start: '',
    end: '',
    note: 'Gostaríamos de avaliar este quarto.',
    createdAt: now,
    status: 'pending',
  })
  house.resources.push(
    {
      id: newId(),
      householdId: house.id,
      name: 'Impressora',
      category: 'technology',
      description: 'Disponível para os moradores mediante conversa.',
      areaId: 'office',
      photo: '',
      ownership: 'member',
      ownerId: owner.id,
      sharing: 'approval',
      allowed: [],
      condition: 'working',
      bookable: false,
    },
    {
      id: newId(),
      householdId: house.id,
      name: 'Geladeira',
      category: 'kitchen',
      description: 'Compartilhada.',
      areaId: 'kitchen',
      photo: '',
      ownership: 'house',
      ownerId: '',
      sharing: 'shared',
      allowed: [],
      condition: 'working',
      bookable: false,
    },
  )
  house.agreements.push({
    id: newId(),
    householdId: house.id,
    title: 'Organizar a cozinha depois de usar',
    description: 'Deixe a bancada limpa e guarde o que utilizou.',
    category: 'care',
    scope: 'area',
    areas: ['kitchen'],
    resources: [],
    status: 'active',
    authorId: owner.id,
    createdAt: now,
    updatedAt: now,
  })
  if (!state.profile.personal)
    state.profile.personal = {
      name: 'Marina Lima',
      preferred: 'Marina',
      avatar: '',
      birthDate: '',
      bio: '',
      occupation: '',
      modes: ['remote', 'student'],
    }
  if (!state.profile.schedule.length)
    state.profile.schedule.push(
      {
        id: newId(),
        title: 'Trabalho remoto',
        category: 'work',
        days: ['mon', 'tue', 'wed', 'thu', 'fri'],
        start: '09:00',
        end: '18:00',
        mode: 'Remoto',
        blocksTasks: true,
        from: '',
        to: '',
        active: true,
        visibility: 'private',
      },
      {
        id: newId(),
        title: 'Faculdade',
        category: 'study',
        days: ['tue', 'thu'],
        start: '19:00',
        end: '22:00',
        mode: 'Presencial',
        blocksTasks: true,
        from: '',
        to: '',
        active: true,
        visibility: 'private',
      },
    )
  if (!Object.keys(state.profile.activities).length)
    state.profile.activities = {
      cook: { preference: 'like', skill: 'experienced' },
      windows: { preference: 'avoid', skill: 'unknown' },
    }
}
