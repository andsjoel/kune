import { z } from 'zod'

export const text = z.string().trim().max(1000)
export const requiredName = text.pipe(
  z
    .string()
    .min(2, 'Digite pelo menos dois caracteres.')
    .max(100, 'Use até 100 caracteres.'),
)
export const localDate = z.union([z.literal(''), z.iso.date()])
const photoUrl = z.url({ protocol: /^https?$/ })
export const photo = z
  .string()
  .trim()
  .transform(
    (value) => value.match(/^\[[^\]]*\]\((https?:\/\/\S+)\)$/i)?.[1] ?? value,
  )
  .refine(
    (value) => value === '' || photoUrl.safeParse(value).success,
    'Cole um link de imagem que comece com https:// ou http://.',
  )
export const visibility = z.enum(['private', 'admins', 'house'])

export const personalSchema = z.object({
  name: requiredName,
  preferred: text,
  avatar: photo,
  birthDate: localDate,
  bio: text,
  occupation: text,
  modes: z.array(
    z.enum([
      'remote',
      'onsite',
      'hybrid',
      'student',
      'retired',
      'variable',
      'other',
      'unknown',
    ]),
  ),
})
export const weekDays = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
] as const
export const scheduleSchema = z
  .object({
    title: requiredName,
    category: z.enum([
      'work',
      'study',
      'exercise',
      'course',
      'family',
      'care',
      'rest',
      'other',
    ]),
    days: z.array(z.enum(weekDays)).min(1, 'Selecione ao menos um dia.'),
    start: z.iso.time({ precision: -1, error: 'Informe o horário de início.' }),
    end: z.iso.time({ precision: -1, error: 'Informe o horário de término.' }),
    mode: text,
    blocksTasks: z.boolean(),
    from: localDate,
    to: localDate,
    active: z.boolean(),
    visibility,
  })
  .refine((b) => !b.start || b.start !== b.end, {
    path: ['end'],
    message: 'O horário de término precisa ser diferente do horário de início.',
  })
  .refine((b) => !b.from || !b.to || b.from <= b.to, {
    path: ['to'],
    message: 'A última data deve ser igual ou posterior à primeira.',
  })
export const availabilitySchema = z.object({
  days: z.array(z.enum(weekDays)),
  preferred: text,
  avoid: text,
  flexible: z.boolean(),
  variable: z.boolean(),
})
export const exceptionSchema = z
  .object({
    from: z.iso.datetime({ local: true }),
    to: z.iso.datetime({ local: true }),
    note: text,
  })
  .refine((period) => period.to > period.from, {
    path: ['to'],
    message: 'O término deve ser posterior ao início.',
  })
export const activitySchema = z.object({
  preference: z.enum(['unknown', 'like', 'neutral', 'avoid', 'cannot']),
  skill: z.enum(['unknown', 'none', 'basic', 'capable', 'experienced']),
})
export const foodSchema = z.object({
  likes: text,
  avoid: text,
  restrictions: text,
  allergies: text,
  collective: z.enum(['neutral', 'often', 'sometimes', 'rarely', 'depends']),
  meals: text,
  cooking: z.enum(['either', 'solo', 'collective']),
  availability: text,
  healthVisibility: visibility,
})
export const privacySchema = z.object({
  profile: visibility,
  schedule: visibility,
  availability: visibility,
  preferences: visibility,
})
export const notificationsSchema = z.object({
  reminders: z.boolean(),
  announcements: z.boolean(),
  requests: z.boolean(),
})
export const profileSchema = z.object({
  userId: z.string(),
  personal: personalSchema.optional(),
  schedule: z.array(scheduleSchema.safeExtend({ id: z.string() })),
  availability: availabilitySchema.optional(),
  exceptions: z.array(exceptionSchema.safeExtend({ id: z.string() })),
  activities: z.record(z.string(), activitySchema),
  food: foodSchema.optional(),
  privacy: privacySchema.optional(),
  notifications: notificationsSchema.optional(),
  shareable: text,
  skipped: z.array(z.string()),
})
export type UserProfile = z.infer<typeof profileSchema>
