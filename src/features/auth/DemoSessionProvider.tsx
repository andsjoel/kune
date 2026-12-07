import type { PropsWithChildren } from 'react'
import { currentMemberId, household, user } from '@/mocks/fixtures'
import { SessionContext, type DemoSession } from './session-context'

const session: DemoSession = {
  mode: 'mock',
  household,
  user,
  memberId: currentMemberId,
}
export function DemoSessionProvider({ children }: PropsWithChildren) {
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  )
}
