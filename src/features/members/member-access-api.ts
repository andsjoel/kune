import type { User } from 'firebase/auth'
import { houseDirectory } from './member-access-schema'

export class MemberApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
export async function memberRequest(
  action: string,
  data: object = {},
  user?: User,
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (user) headers.Authorization = 'Bearer ' + (await user.getIdToken())
  const result = await fetch('/api/house-members', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action, ...data }),
  })
  const content = await result.json().catch(() => null)
  if (!result.ok || !content) {
    throw new MemberApiError(
      result.status,
      content?.error ?? 'Gestão de moradores indisponível neste servidor.',
    )
  }
  return content as unknown
}
export async function getHouseDirectory(user: User) {
  return houseDirectory.parse(await memberRequest('directory', {}, user))
}
