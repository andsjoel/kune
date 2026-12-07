import { z } from 'zod'
import { photo, requiredName, text } from '@/features/profile/profile-schema'

export const areaTypes = [
  'bedroom',
  'bathroom',
  'powder-room',
  'living',
  'dining',
  'tv',
  'kitchen',
  'pantry',
  'laundry',
  'service',
  'office',
  'garage',
  'parking',
  'porch',
  'balcony',
  'garden',
  'yard',
  'outdoors',
  'pool',
  'gourmet',
  'barbecue',
  'hall',
  'stairs',
  'storage',
  'closet',
  'recreation',
  'guest',
  'custom',
] as const
export const optionalNumber = z
  .union([
    z.literal(''),
    z.string().regex(/^\d+(?:[.,]\d+)?$/, 'Informe um número positivo.'),
  ])
  .transform((v) => v.replace(',', '.'))
export const areaSchema = z.object({
  type: z.enum(areaTypes),
  name: requiredName,
  description: text,
  photo,
  floor: text,
  size: optionalNumber,
  capacity: optionalNumber,
  features: z.array(z.string()),
  access: z.enum(['private', 'shared', 'restricted']),
  allowed: z.array(z.string()),
  maintenance: z.array(z.string()),
  occupancy: z.enum(['none', 'individual', 'family', 'group']),
  reservation: z.enum(['none', 'automatic', 'approval']),
  parentId: z.string(),
  inherit: z.boolean(),
  state: z.enum(['undefined', 'available', 'unavailable']),
  archived: z.boolean(),
})
export const areaRecord = areaSchema.extend({
  id: z.string(),
  householdId: z.string(),
})
export type HouseholdArea = z.infer<typeof areaRecord>
