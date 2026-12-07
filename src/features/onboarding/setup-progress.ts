import type { Setup } from './setup-repository'
import { effectiveArea } from '@/features/households/household-service'

type State = 'pending' | 'partial' | 'done' | 'skipped' | 'na'
type Step = {
  key: string
  label: string
  path: string
  state: State
  optional?: boolean
}
export function profileSteps({ profile: p }: Setup): Step[] {
  const step = (
    key: string,
    label: string,
    done: boolean,
    optional = true,
  ): Step => ({
    key,
    label,
    path: '/profile/' + key,
    state: done ? 'done' : p.skipped.includes(key) ? 'skipped' : 'pending',
    optional,
  })
  return [
    step('personal-info', 'Informações básicas', !!p.personal, false),
    step('schedule', 'Rotina pessoal', p.schedule.length > 0),
    step(
      'availability',
      'Disponibilidade',
      !!p.availability || p.exceptions.length > 0,
    ),
    step(
      'skills',
      'Habilidades',
      Object.values(p.activities).some((a) => a.skill !== 'unknown'),
    ),
    step(
      'preferences',
      'Preferências',
      Object.values(p.activities).some((a) => a.preference !== 'unknown'),
    ),
    step('food', 'Alimentação', !!p.food),
    step('privacy', 'Privacidade', !!p.privacy),
  ]
}
export function householdSteps({ house: h }: Setup): Step[] {
  const step = (
    key: string,
    label: string,
    path: string,
    done: boolean,
    optional = false,
    partial = false,
  ): Step => ({
    key,
    label,
    path,
    state: done
      ? 'done'
      : h?.skipped.includes(key) && optional
        ? 'skipped'
        : partial
          ? 'partial'
          : 'pending',
    optional,
  })
  const areas = h?.areas.filter((a) => !a.archived) ?? []
  const distinct = areas.filter(
    (a) => h && effectiveArea(h, a).id === a.id && a.occupancy !== 'none',
  )
  const configured = distinct.filter((a) =>
    h?.occupancies.some((o) => o.areaId === a.id && !o.endedAt),
  )
  return [
    step('house', 'Casa criada', '/house/edit', !!h),
    step(
      'info',
      'Informações gerais',
      '/house/edit',
      !!(h?.city || h?.description || h?.property),
      true,
    ),
    step(
      'members',
      'Moradores',
      '/house/members',
      !!h?.members.some((m) => m.status !== 'inactive'),
    ),
    step(
      'families',
      'Núcleos familiares',
      '/house/families',
      !!h?.families.some(
        (f) => !f.archived && h.members.some((m) => m.familyId === f.id),
      ),
      true,
      !!h?.families.length,
    ),
    step('areas', 'Ambientes', '/house/areas', areas.length > 0),
    h && areas.length && !distinct.length
      ? {
          key: 'occupancy',
          label: 'Ocupação',
          path: '/house/occupancy',
          state: 'na',
        }
      : step(
          'occupancy',
          'Ocupação',
          '/house/occupancy',
          !!distinct.length && configured.length === distinct.length,
          false,
          configured.length > 0,
        ),
    step(
      'resources',
      'Recursos',
      '/house/resources',
      !!h?.resources.length,
      true,
    ),
    step(
      'agreements',
      'Combinados',
      '/house/agreements',
      !!h?.agreements.some((a) => a.status === 'active'),
      true,
      !!h?.agreements.length,
    ),
  ]
}
export function completion(steps: Step[]) {
  const relevant = steps.filter((step) => step.state !== 'na')
  const done = relevant.filter(
    (step) => step.state === 'done' || step.state === 'skipped',
  ).length
  return {
    done,
    total: relevant.length,
    percent: relevant.length ? Math.round((done / relevant.length) * 100) : 0,
  }
}
