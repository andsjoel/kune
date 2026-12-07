import { useQuery } from '@tanstack/react-query'
import { readAccountAccess } from '@/services/firebase/account-access'
import { useAuth } from './auth-context'

export const accessKey = (uid: string | undefined) =>
  ['accountAccess', uid] as const
export function useAccess() {
  const auth = useAuth()
  const uid = auth.user?.uid
  const query = useQuery({
    queryKey: accessKey(uid),
    queryFn: () => readAccountAccess(uid!),
    enabled: !!uid,
    staleTime: 0,
    refetchInterval: 60000,
  })
  return {
    ...auth,
    hasAccess: !!uid && query.data === true && !query.isError,
    checking: !!uid && query.isPending,
    accessError: query.isError,
  }
}
