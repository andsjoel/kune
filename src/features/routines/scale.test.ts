import { expect, it } from 'vitest'
import { houseDirectory } from '../members/member-access-schema'
import { planWeek } from './scale'

it('gera tarefas da semana por peso e respeita responsáveis e horários do ambiente', () => {
  const directory = houseDirectory.parse({
    admin: true,
    house: { name: 'Maceio', zip: '', address: '', district: '', started: '' },
    groups: [],
    members: [
      { id: 'ana', name: 'Ana', status: 'active', avatar: '' },
      { id: 'bia', name: 'Bia', status: 'pending', avatar: '' },
      { id: 'caio', name: 'Caio', status: 'active', avatar: '' },
    ],
    areas: [
      {
        id: 'cozinha',
        name: 'Cozinha',
        type: 'kitchen',
        access: 'private',
        responsibleIds: ['ana', 'bia'],
      },
    ],
    services: [{ id: 'louca', name: 'Lavar louça', weight: '3' }],
    routines: [
      {
        id: 'rotina',
        name: 'Louça à noite',
        serviceId: 'louca',
        areaId: 'cozinha',
        frequency: 'weekly',
        days: ['mon', 'tue'],
        start: '2026-12-07',
        timeMode: 'fixed',
        time: '19:00',
        strategy: 'balanced',
        participants: ['ana', 'bia', 'caio'],
      },
    ],
  })
  const tasks = planWeek(
    directory,
    '2026-12-07',
    new Map([
      [
        'ana',
        [{ days: ['mon'], start: '18:00', end: '20:00', from: '', to: '' }],
      ],
    ]),
    [],
  )
  expect(
    tasks.map(({ date, assignee, weight }) => ({ date, assignee, weight })),
  ).toEqual([
    { date: '2026-12-07', assignee: 'bia', weight: 3 },
    { date: '2026-12-08', assignee: 'ana', weight: 3 },
  ])
  const fixed = {
    ...directory,
    routines: directory.routines.map((routine) => ({
      ...routine,
      strategy: 'fixed' as const,
      assignee: 'ana',
    })),
  }
  const window = { from: '2026-12-08', through: '2026-12-13' }
  const generated = planWeek(
    fixed,
    '2026-12-07',
    new Map(),
    [],
    undefined,
    window,
  )
  expect(generated).toMatchObject([{ date: '2026-12-08', assignee: 'ana' }])
  expect(
    planWeek(fixed, '2026-12-07', new Map(), generated, undefined, window),
  ).toEqual([])
})
