import { z } from 'zod'
import { requiredName } from '../profile/profile-schema.js'

export const planningId = z
  .string()
  .regex(/^[\w-]{1,128}$/, 'Selecione uma opção.')
const reference = planningId
export const serviceDraft = z.object({
  name: requiredName,
  weight: z.enum(['1', '2', '3', '4', '5']),
})
export const frequencies = {
  once: 'Única vez',
  daily: 'Diariamente',
  weekly: 'Semanalmente',
  fortnightly: 'Quinzenal',
  monthly: 'Mensal',
} as const
export const timeModes = {
  flexible: 'O responsável escolhe',
  fixed: 'Horário definido',
  deadline: 'Horário limite',
} as const
export const strategies = {
  fixed: 'Responsável fixo',
  rotation: 'Rodízio',
  balanced: 'Sorteio equilibrado',
  family: 'Por núcleo familiar',
  volunteer: 'Voluntário',
} as const
export const scaleDistribution = z.enum(['balanced', 'rotation', 'volunteer'])
export type ScaleDistribution = z.infer<typeof scaleDistribution>
const days = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
const strategy = z.enum([
  'fixed',
  'rotation',
  'balanced',
  'family',
  'volunteer',
])
export const routineDraft = z
  .object({
    name: requiredName,
    serviceId: reference,
    areaId: reference,
    frequency: z.enum(['once', 'daily', 'weekly', 'fortnightly', 'monthly']),
    days: z.array(days),
    start: z.iso.date({ error: 'Informe a data de início.' }),
    timeMode: z.enum(['flexible', 'fixed', 'deadline']),
    time: z.string(),
    strategy: strategy.default('volunteer'),
    assignee: z.union([reference, z.literal('')]).default(''),
    groupId: z.union([reference, z.literal('')]).default(''),
    participants: z.array(reference).default([]),
  })
  .superRefine((routine, context) => {
    if (routine.strategy === 'fixed' && !routine.assignee)
      context.addIssue({
        code: 'custom',
        path: ['assignee'],
        message: 'Escolha o responsável.',
      })
    if (routine.strategy === 'family' && !routine.groupId)
      context.addIssue({
        code: 'custom',
        path: ['groupId'],
        message: 'Escolha o núcleo.',
      })
    if (
      ['rotation', 'balanced'].includes(routine.strategy) &&
      !routine.participants.length
    )
      context.addIssue({
        code: 'custom',
        path: ['participants'],
        message: 'Selecione os participantes.',
      })
    if (
      ['weekly', 'fortnightly'].includes(routine.frequency) &&
      !routine.days.length
    )
      context.addIssue({
        code: 'custom',
        path: ['days'],
        message: 'Selecione pelo menos um dia.',
      })
    if (
      routine.timeMode !== 'flexible' &&
      !z.iso.time({ precision: -1 }).safeParse(routine.time).success
    )
      context.addIssue({
        code: 'custom',
        path: ['time'],
        message: 'Informe a hora e os minutos.',
      })
  })
  .transform((routine) => ({
    ...routine,
    days: ['once', 'monthly'].includes(routine.frequency)
      ? []
      : [...new Set(routine.days)],
    time: routine.timeMode === 'flexible' ? '' : routine.time,
    assignee: routine.strategy === 'fixed' ? routine.assignee : '',
    groupId: routine.strategy === 'family' ? routine.groupId : '',
    participants: ['rotation', 'balanced'].includes(routine.strategy)
      ? [...new Set(routine.participants)]
      : [],
  }))
export const serviceRecord = serviceDraft.extend({
  id: z.string(),
  areaId: reference.optional(),
})
export const routineRecord = z.object({
  id: z.string(),
  ...routineDraft.in.shape,
  areaId: reference.optional(),
})
export type ServiceDraft = z.infer<typeof serviceDraft>
export type RoutineDraft = z.infer<typeof routineDraft>

export const occurrenceRecord = z.object({
  id: z.string(),
  routineId: z.string().optional(),
  serviceId: reference,
  areaId: reference.optional(),
  name: requiredName,
  date: z.iso.date(),
  weight: z.number().int().min(1).max(5),
  timeMode: z.enum(['flexible', 'fixed', 'deadline']),
  time: z.string(),
  assignee: z.string(),
  groupId: z.string(),
  eligibility: z.array(reference),
  volunteer: z.boolean(),
  done: z.boolean().default(false),
})
export const weekRecord = z.object({
  confirmed: z.boolean().default(false),
  tasks: z.array(occurrenceRecord).default([]),
})
export const previewRecord = weekRecord.extend({ signature: z.string() })
export const adHocDraft = z.object({
  name: requiredName.optional(),
  serviceId: reference,
  areaId: reference,
  date: z.iso.date({ error: 'Informe a data.' }),
  time: z.union([z.literal(''), z.iso.time({ precision: -1 })]),
  strategy: z.enum(['fixed', 'balanced', 'volunteer']),
  assignee: z.union([reference, z.literal('')]),
})
export const taskCreationDraft = z.discriminatedUnion('kind', [
  adHocDraft.extend({ kind: z.literal('single'), name: requiredName }),
  routineDraft.in
    .safeExtend({ kind: z.literal('recurring') })
    .transform((data) => ({
      ...routineDraft.parse(data),
      kind: 'recurring' as const,
    })),
])
export const blockingPeriods = z.array(
  z.object({
    days: z.array(days),
    start: z.iso.time({ precision: -1 }),
    end: z.iso.time({ precision: -1 }),
    from: z.union([z.literal(''), z.iso.date()]),
    to: z.union([z.literal(''), z.iso.date()]),
  }),
)
export type Occurrence = z.infer<typeof occurrenceRecord>
export type BlockingPeriods = z.infer<typeof blockingPeriods>
