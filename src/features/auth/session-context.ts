import { createContext, useContext } from 'react'
import type { Household, User } from '@/types/domain'

export interface DemoSession {
  mode: 'mock'
  household: Household
  user: User
  memberId: string
}
export const SessionContext = createContext<DemoSession | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('Sessão demonstrativa indisponível.')
  return session
}
