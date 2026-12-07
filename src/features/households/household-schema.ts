import { z } from 'zod'
import {
  localDate,
  photo,
  requiredName,
  text,
} from '@/features/profile/profile-schema'
import { areaRecord, optionalNumber } from '@/features/areas/area-schema'

export const houseInfo = z.object({
  name: requiredName,
  zip: text.optional(),
  cover: photo,
  description: text,
  property: z.enum([
    '',
    'house',
    'apartment',
    'country',
    'farm',
    'shared',
    'other',
  ]),
  tenure: z.enum(['', 'rented', 'owned', 'lent', 'other']),
  country: text,
  state: text,
  city: text,
  district: text,
  address: text,
  size: optionalNumber,
  floors: optionalNumber,
  planned: localDate,
  started: localDate,
  timezone: text.refine((v) => {
    try {
      new Intl.DateTimeFormat('pt-BR', { timeZone: v })
      return !!v
    } catch {
      return false
    }
  }, 'Informe um fuso IANA válido.'),
  status: z.enum(['planning', 'setup', 'active', 'archived']),
})
const scoped = { id: z.string(), householdId: z.string() }
export const memberInfo = z.object({
  name: requiredName,
  kind: z.enum(['adult', 'dependent', 'child', 'other']),
  role: z.enum(['owner', 'admin', 'resident', 'dependent']),
  familyId: z.string(),
  status: z.enum(['active', 'invited', 'inactive']),
  joined: localDate,
  left: localDate,
})
export const memberRecord = memberInfo.extend({
  ...scoped,
  userId: z.string().optional(),
})
export const familyInfo = z.object({
  name: requiredName,
  tone: z.enum(['green', 'blue', 'purple', 'coral', 'yellow']),
  avatar: photo,
  description: text,
  leaders: z.array(z.string()),
  archived: z.boolean(),
})
export const familyRecord = familyInfo.extend(scoped)
export const assignmentInfo = z
  .object({
    kind: z.enum(['individual', 'family', 'group']),
    targets: z.array(z.string()).min(1, 'Selecione o ocupante.'),
    start: localDate,
    end: localDate,
    note: text,
  })
  .refine((v) => !v.start || !v.end || v.end >= v.start, {
    path: ['end'],
    message: 'Confira o intervalo.',
  })
export const occupancyRecord = assignmentInfo.safeExtend({
  ...scoped,
  areaId: z.string(),
  actorId: z.string(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().optional(),
})
export const requestRecord = assignmentInfo.safeExtend({
  ...scoped,
  areaId: z.string(),
  requesterId: z.string(),
  createdAt: z.iso.datetime(),
  status: z.enum(['pending', 'approved', 'rejected', 'cancelled']),
  decidedBy: z.string().optional(),
  decidedAt: z.iso.datetime().optional(),
  decisionNote: text.optional(),
})
export const resourceInfo = z.object({
  name: requiredName,
  category: z.enum([
    'kitchen',
    'laundry',
    'tools',
    'technology',
    'transport',
    'other',
  ]),
  description: text,
  areaId: z.string(),
  photo,
  ownership: z.enum(['member', 'family', 'house', 'property', 'unknown']),
  ownerId: z.string(),
  sharing: z.enum(['personal', 'family', 'shared', 'approval', 'restricted']),
  allowed: z.array(z.string()),
  condition: z.enum(['working', 'maintenance', 'inactive']),
  bookable: z.boolean(),
})
export const resourceRecord = resourceInfo.extend(scoped)
export const agreementInfo = z.object({
  title: requiredName,
  description: text.pipe(z.string().min(2, 'Descreva o combinado.')),
  category: z.enum(['care', 'visits', 'noise', 'resources', 'other']),
  scope: z.enum(['house', 'area', 'resource']),
  areas: z.array(z.string()),
  resources: z.array(z.string()),
  status: z.enum(['draft', 'proposed', 'active', 'archived']),
})
export const agreementRecord = agreementInfo.extend({
  ...scoped,
  authorId: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export const householdRecord = houseInfo.extend({
  id: z.string(),
  members: z.array(memberRecord),
  families: z.array(familyRecord),
  areas: z.array(areaRecord),
  occupancies: z.array(occupancyRecord),
  requests: z.array(requestRecord),
  resources: z.array(resourceRecord),
  agreements: z.array(agreementRecord),
  skipped: z.array(z.string()),
})
export type HouseholdSetup = z.infer<typeof householdRecord>
export type HouseholdMember = z.infer<typeof memberRecord>
export type FamilyUnit = z.infer<typeof familyRecord>
export type AreaOccupancy = z.infer<typeof occupancyRecord>
export type AreaOccupancyRequest = z.infer<typeof requestRecord>
export type HouseholdResource = z.infer<typeof resourceRecord>
export type HouseholdAgreement = z.infer<typeof agreementRecord>
