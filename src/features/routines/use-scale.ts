import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import { memberRequest } from '@/features/members/member-access-api'
import { HOUSE } from '@/config/house'
import { weekRecord } from './planning-schema'
import { currentHouseDate, monday } from './scale'

export { currentHouseDate } from './scale'

export function useScale(week: string | 'all' = monday(currentHouseDate())) {
  const { user } = useAuth()
  const client = useQueryClient()
  const key = ['scale', HOUSE.id, user?.uid] as const
  const query = useQuery({
    queryKey: [...key, week],
    enabled: !!user,
    queryFn: async () =>
      weekRecord.parse(
        await memberRequest(
          week === 'all' ? 'list-occurrences' : 'read-week',
          { week },
          user ?? undefined,
        ),
      ),
  })
  const mutation = useMutation({
    mutationFn: ({ action, data }: { action: string; data?: object }) => {
      if (!user) throw Error('Entre na sua conta.')
      return memberRequest(action, { week, ...data }, user)
    },
    onSuccess: async (_result, variables) => {
      if (variables.action !== 'preview-week')
        await client.invalidateQueries({ queryKey: key })
    },
  })
  return {
    query,
    user,
    week,
    mutate: mutation.mutateAsync,
    busy: mutation.isPending,
  }
}
