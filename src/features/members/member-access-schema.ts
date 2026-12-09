import { z } from 'zod'
import { serviceRecord, routineRecord } from '../routines/planning-schema.js'
import { digitsOnly } from '../../lib/brazilian-formats.js'
import { sharedAreaRecord } from '../areas/shared-area-schema.js'
import { phoneSchema, pinSchema } from '../auth/credentials.js'
import {
  localDate,
  photo,
  requiredName,
  text,
} from '../profile/profile-schema.js'

export const memberDraft = z.object({ name: requiredName, phone: phoneSchema })
export const directoryId = z.string().regex(/^[\w-]{1,128}$/)
export const directoryMember = z.object({
  id: z.string(),
  name: z.string(),
  avatar: z.string(),
  avatarUpdatedAt: z.number().optional(),
  status: z.enum(['pending', 'active', 'reset']),
  phone: z.string().optional(),
  code: z.string().optional(),
  admin: z.boolean().optional(),
})
export const groupDraft = z.object({
  name: requiredName,
  members: z
    .array(directoryId)
    .min(1, 'Selecione pelo menos um morador.')
    .max(30),
})
export const houseDetails = z.object({
  name: requiredName,
  zip: z
    .string()
    .trim()
    .regex(/^(?:\d{5}-?\d{3})?$/, 'Informe um CEP com oito dígitos.')
    .transform(digitsOnly),
  address: text,
  district: text,
  started: localDate,
})
export const houseDirectory = z.object({
  admin: z.boolean(),
  members: z.array(directoryMember),
  groups: z.array(
    groupDraft.extend({ id: z.string(), members: z.array(z.string()) }),
  ),
  house: houseDetails,
  areas: z.array(sharedAreaRecord).default([]),
  services: z.array(serviceRecord).default([]),
  routines: z.array(routineRecord).default([]),
})
export const profileDraft = z.object({
  name: requiredName,
  avatar: photo.optional(),
})
export const invitation = z.object({ phone: phoneSchema, code: pinSchema })
export const activation = invitation.extend({ password: pinSchema })
export type DirectoryMember = z.infer<typeof directoryMember>
export type HouseDirectory = z.infer<typeof houseDirectory>
