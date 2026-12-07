import { z } from 'zod'
import { requiredName } from '../profile/profile-schema.ts'

export const sharedAreaTypes = [
  'bedroom',
  'suite',
  'bathroom',
  'living',
  'kitchen',
  'laundry',
  'office',
  'garage',
  'outdoors',
  'custom',
] as const

export const sharedAreaDraft = z.object({
  type: z.enum(sharedAreaTypes),
  name: requiredName,
  access: z.enum(['shared', 'private']),
  responsibleIds: z.array(z.string().regex(/^[\w-]{1,128}$/)),
})
export const sharedAreaRecord = sharedAreaDraft.extend({ id: z.string() })
export const sharedAreaWrite = sharedAreaDraft.extend({
  excludedIds: sharedAreaDraft.shape.responsibleIds,
})
export type SharedAreaDraft = z.infer<typeof sharedAreaDraft>
export type SharedArea = z.infer<typeof sharedAreaRecord>
export type SharedAreaWrite = z.infer<typeof sharedAreaWrite>
