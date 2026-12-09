import { Avatar } from 'radix-ui'
import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { z } from 'zod'
import { HOUSE } from '@/config/house'
import { useAuth } from '@/features/auth/auth-context'
import { memberRequest } from '@/features/members/member-access-api'

export function ResidentAvatarImage({
  reference,
  ...props
}: ComponentProps<typeof Avatar.Image> & { reference: string }) {
  const { user } = useAuth()
  const { data } = useQuery({
    queryKey: ['resident-avatar', HOUSE.id, user?.uid, reference],
    enabled: !!user,
    staleTime: Infinity,
    retry: false,
    queryFn: async () =>
      z
        .object({ image: z.string() })
        .parse(
          await memberRequest('read-avatar', { reference }, user ?? undefined),
        ),
  })
  return data ? (
    <Avatar.Image {...props} src={`data:image/jpeg;base64,${data.image}`} />
  ) : null
}
