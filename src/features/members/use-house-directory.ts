import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HOUSE } from '@/config/house'
import { useAuth } from '@/features/auth/auth-context'
import { useSetup } from '@/features/onboarding/use-setup'
import { getHouseDirectory, memberRequest } from './member-access-api'
import type { HouseDirectory } from './member-access-schema'

export function useHouseDirectory() {
  const { user } = useAuth()
  const { query: setup } = useSetup()
  const uid = user?.uid
  const localAvatar = setup.data?.profile.personal?.avatar
  const select = useCallback(
    (directory: HouseDirectory) => {
      if (!uid || !localAvatar) return directory
      return {
        ...directory,
        members: directory.members.map((member) =>
          member.id === uid && !member.avatar
            ? { ...member, avatar: localAvatar }
            : member,
        ),
      }
    },
    [uid, localAvatar],
  )
  const key = ['house-directory', HOUSE.id, user?.uid] as const
  const client = useQueryClient()
  const query = useQuery({
    queryKey: key,
    queryFn: () => getHouseDirectory(user!),
    enabled: !!user,
    select,
  })
  const mutation = useMutation({
    mutationFn: ({ action, data }: { action: string; data: object }) => {
      if (!user) throw Error('Entre na sua conta.')
      return memberRequest(action, data, user)
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key })
    },
  })
  return { user, query, mutate: mutation.mutateAsync }
}
