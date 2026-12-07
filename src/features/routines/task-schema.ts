import { z } from 'zod'

const assignment = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('member'), memberId: z.string() }),
  z.object({ kind: z.literal('family'), familyUnitId: z.string() }),
  z.object({ kind: z.literal('group'), memberIds: z.array(z.string()) }),
  z.object({ kind: z.literal('household') }),
])
export const taskSchema = z.array(
  z.object({
    id: z.string(),
    householdId: z.string(),
    title: z.string(),
    areaId: z.string(),
    routineId: z.string().optional(),
    assignment,
    dueAt: z.iso.datetime(),
    completedAt: z.iso.datetime().optional(),
  }),
)
