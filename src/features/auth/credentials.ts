import { z } from 'zod'
import { normalizePhone } from '../../lib/brazilian-formats.js'

export const phoneSchema = z
  .string()
  .regex(/^[\d\s()+.-]+$/, 'Informe um celular válido.')
  .transform(normalizePhone)
  .pipe(z.string().regex(/^[1-9]{2}9\d{8}$/, 'Informe o celular com DDD.'))
export const pinSchema = z
  .string()
  .regex(/^\d{6}$/, 'A senha deve ter 6 dígitos.')
export const inviteSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^(?:\d{6}|[a-f0-9]{32})$/,
    'Abra o link de convite ou informe o código recebido.',
  )
export const loginSchema = z.object({ phone: phoneSchema, password: pinSchema })

export function phoneEmail(phone: string) {
  return phone + '@kune.account'
}
