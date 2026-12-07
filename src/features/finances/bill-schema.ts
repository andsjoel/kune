import { z } from 'zod'

const id = z.string().regex(/^[\w-]{1,128}$/)

export const billWeekdays = {
  mon: 'Segunda-feira',
  tue: 'Terça-feira',
  wed: 'Quarta-feira',
  thu: 'Quinta-feira',
  fri: 'Sexta-feira',
  sat: 'Sábado',
  sun: 'Domingo',
} as const

const annualDate = z
  .strictObject({
    day: z.number().int().min(1).max(31),
    month: z.number().int().min(1).max(12),
  })
  .refine(
    ({ day, month }) => day <= new Date(Date.UTC(2000, month, 0)).getUTCDate(),
    'Informe um dia válido para o mês.',
  )

const dueDate = z.union([
  annualDate,
  z.strictObject({ day: z.number().int().min(1).max(31) }),
  z.strictObject({
    weekday: z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']),
  }),
  z.strictObject({ date: z.iso.date() }),
])

export const billFrequencies = {
  once: 'Única',
  weekly: 'Semanal',
  biweekly: 'Quinzenal',
  monthly: 'Mensal',
  yearly: 'Anual',
} as const

export const billDraft = z
  .strictObject({
    name: z.string().trim().min(1, 'Informe o nome da conta.').max(100),
    cents: z
      .number()
      .int()
      .min(1, 'Informe um valor maior que zero.')
      .max(999999999),
    frequency: z.enum(['once', 'weekly', 'biweekly', 'monthly', 'yearly']),
    dueDate: dueDate.optional(),
    division: z.enum(['members', 'groups']),
    shares: z
      .array(
        z.object({
          targetId: id,
          fixedCents: z.number().int().min(0).max(999999999).optional(),
        }),
      )
      .min(1, 'Selecione quem vai dividir a conta.')
      .max(30, 'Selecione até 30 responsáveis.'),
  })
  .refine(
    (bill) =>
      new Set(bill.shares.map((share) => share.targetId)).size ===
      bill.shares.length,
    {
      message: 'Cada participante pode ser selecionado uma vez.',
      path: ['shares'],
    },
  )
  .superRefine(({ cents, shares }, context) => {
    const { fixedTotal, automaticCount } = billAllocation(shares)
    if (fixedTotal > cents || (!automaticCount && fixedTotal < cents)) {
      context.addIssue({
        code: 'custom',
        path: ['shares'],
        message:
          fixedTotal > cents
            ? 'As cotas fixas ultrapassam o valor da conta.'
            : 'Ajuste as cotas para cobrir o total ou deixe uma cota no automático.',
      })
    }
  })
  .refine(
    ({ frequency, dueDate }) => {
      if (!dueDate || 'month' in dueDate) return true
      if ('weekday' in dueDate) return frequency === 'weekly'
      if ('date' in dueDate)
        return frequency === 'once' || frequency === 'biweekly'
      return frequency === 'monthly'
    },
    {
      path: ['dueDate'],
      message: 'Informe o vencimento conforme a frequência.',
    },
  )

export const billRecord = billDraft.safeExtend({ id })
export const billWrite = billDraft.safeExtend({ id: id.optional() })
export const billMonth = z.iso.date().refine((value) => value.endsWith('-01'))
export const monthlyBillRecord = billRecord.safeExtend({
  paidTargets: z.array(id).default([]),
})
export type BillDraft = z.infer<typeof billDraft>
export type Bill = z.infer<typeof billRecord>

export function billAllocation(shares: BillDraft['shares']) {
  const fixedShares = shares.filter(
    ({ fixedCents }) => fixedCents !== undefined,
  )
  return {
    fixedTotal: fixedShares.reduce(
      (sum, { fixedCents }) => sum + (fixedCents ?? 0),
      0,
    ),
    automaticCount: shares.length - fixedShares.length,
  }
}
