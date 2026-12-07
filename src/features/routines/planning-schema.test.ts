import { expect, it } from 'vitest'
import {
  routineDraft,
  serviceDraft,
  taskCreationDraft,
} from './planning-schema'

it('valida peso, dias recorrentes e horário de uma rotina', () => {
  expect(
    serviceDraft.safeParse({
      name: 'Lavar louça',
      areaId: 'cozinha',
      weight: '6',
    }).success,
  ).toBe(false)
  const base = {
    name: 'Louça',
    serviceId: 'louca',
    areaId: 'cozinha',
    frequency: 'weekly',
    days: [],
    start: '2026-12-03',
    timeMode: 'fixed',
    time: '',
  }
  expect(serviceDraft.parse({ name: 'Lavar louça', weight: '1' })).toEqual({
    name: 'Lavar louça',
    weight: '1',
  })
  expect(routineDraft.safeParse(base).success).toBe(false)
  expect(
    routineDraft.parse({ ...base, days: ['mon'], time: '09:30' }),
  ).toMatchObject({ days: ['mon'], time: '09:30' })
  expect(
    taskCreationDraft.parse({
      ...base,
      kind: 'recurring',
      days: ['mon'],
      time: '09:30',
    }),
  ).toMatchObject({ kind: 'recurring', days: ['mon'] })
  expect(
    taskCreationDraft.parse({
      kind: 'single',
      name: 'Louça hoje',
      serviceId: 'louca',
      areaId: 'cozinha',
      date: '2026-12-03',
      time: '',
      strategy: 'volunteer',
      assignee: '',
    }),
  ).toMatchObject({ kind: 'single', name: 'Louça hoje' })
  expect(
    routineDraft.parse({
      ...base,
      frequency: 'once',
      timeMode: 'flexible',
      days: ['mon'],
      time: '09:30',
    }),
  ).toMatchObject({ days: [], time: '' })
})
