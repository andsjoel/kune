import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import {
  setupRepositoryFor,
  LOCAL_USER,
  type SetupChange,
} from './setup-repository'

export function useSetup() {
  const uid = useAuth().user?.uid
  const key = ['setup', uid ?? LOCAL_USER] as const
  const setupRepository = setupRepositoryFor(uid)
  const client = useQueryClient()
  const query = useQuery({ queryKey: key, queryFn: setupRepository.get })
  const save = useMutation({
    mutationFn: (change: SetupChange) => setupRepository.update(change),
    onSuccess: (state) => {
      client.setQueryData(key, state)
    },
  })
  return { query, save: save.mutateAsync }
}
