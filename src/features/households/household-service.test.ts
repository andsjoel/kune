import { describe, expect, it } from 'vitest'
import {
  emptySetup,
  setupRepository,
} from '@/features/onboarding/setup-repository'
import { loadDemo } from '@/features/onboarding/demo-setup'
import {
  completion,
  householdSteps,
  profileSteps,
} from '@/features/onboarding/setup-progress'
import { scheduleSchema } from '@/features/profile/profile-schema'
import { areaSchema } from '@/features/areas/area-schema'
import {
  areaOccupancy,
  assignOccupancy,
  currentMember,
  decideRequest,
  requestOccupancy,
  saveArea,
} from './household-service'

function demonstration() {
  const setup = emptySetup()
  loadDemo(setup)
  if (!setup.house) throw new Error('Casa de teste indisponível.')
  return setup.house
}

describe('configuração da casa', () => {
  it('aceita um turno noturno e rejeita horários iguais e inválidos', () => {
    const block = {
      title: 'Plantão',
      category: 'work',
      days: ['mon'],
      start: '22:00',
      end: '06:00',
      mode: '',
      blocksTasks: true,
      from: '',
      to: '',
      active: true,
      visibility: 'private',
    }
    expect(scheduleSchema.safeParse(block).success).toBe(true)
    expect(scheduleSchema.safeParse({ ...block, end: '22:00' }).success).toBe(
      false,
    )
    expect(scheduleSchema.safeParse({ ...block, end: '28:00' }).success).toBe(
      false,
    )
  })
  it('preserva o banheiro independente, impede ciclo e rejeita vínculos externos', () => {
    const house = demonstration()
    const bedroom = house.areas.find((item) => item.id === 'open-room')!
    const original = house.areas.length
    saveArea(house, bedroom.id, areaSchema.parse(bedroom), 'bath', '')
    saveArea(house, bedroom.id, areaSchema.parse(bedroom), 'bath', '')
    expect(house.areas).toHaveLength(original)
    expect(house.areas.find((item) => item.id === 'bath')?.parentId).toBe(
      bedroom.id,
    )
    expect(() =>
      saveArea(
        house,
        bedroom.id,
        { ...areaSchema.parse(bedroom), parentId: 'bath' },
        '',
        '',
      ),
    ).toThrow(/ciclo/)
    expect(() =>
      saveArea(
        house,
        bedroom.id,
        { ...areaSchema.parse(bedroom), parentId: 'outra-casa' },
        '',
        '',
      ),
    ).toThrow()
    expect(() =>
      saveArea(
        house,
        bedroom.id,
        { ...areaSchema.parse(bedroom), archived: true },
        '',
        '',
      ),
    ).toThrow(/filhos/)
  })
  it('revalida pedidos concorrentes e reflete a ocupação na suíte', async () => {
    await setupRepository.update((state) => {
      Object.assign(state, emptySetup())
      loadDemo(state)
    })
    const first = await setupRepository.update((state) => {
      const house = state.house!
      const owner = currentMember(house)
      requestOccupancy(house, 'open-room', {
        kind: 'family',
        targets: [owner.familyId],
        start: '',
        end: '',
        note: 'Segundo pedido',
      })
      decideRequest(house, house.requests[0].id, 'approved')
    })
    const house = first.house!
    const rejected = house.requests[1].id
    await expect(
      setupRepository.update((state) =>
        decideRequest(state.house!, rejected, 'approved'),
      ),
    ).rejects.toThrow(/conflitante/)
    const persisted = await setupRepository.get()
    expect(persisted.house?.requests[1].status).toBe('pending')
    await setupRepository.update((state) =>
      decideRequest(state.house!, rejected, 'cancelled'),
    )
    expect((await setupRepository.get()).house?.requests[1].status).toBe(
      'cancelled',
    )
    expect(
      areaOccupancy(
        house,
        house.areas.find((a) => a.id === 'suite-bath')!,
      )?.targets,
    ).toEqual(['1'])
    expect(() =>
      assignOccupancy(house, 'suite-bath', {
        kind: 'family',
        targets: ['2'],
        start: '',
        end: '',
        note: '',
      }),
    ).toThrow()
  })
  it('calcula o progresso de cada dimensão e respeita etapas opcionais', () => {
    const setup = emptySetup()
    expect(completion(profileSteps(setup)).percent).toBe(0)
    expect(completion(householdSteps(setup)).percent).toBe(0)
    setup.profile.skipped.push('food')
    expect(completion(profileSteps(setup)).done).toBe(1)
    expect(completion(householdSteps(setup)).done).toBe(0)
    loadDemo(setup)
    expect(completion(householdSteps(setup)).done).toBeGreaterThan(0)
  })
})
