import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { HOUSE } from '@/config/house'
import { useAuth } from '@/features/auth/auth-context'
import { memberRequest } from '@/features/members/member-access-api'
import { monthlyBillRecord, type Bill, type BillDraft } from './bill-schema'

export function useBills(month: string) {
  const { user } = useAuth()
  const client = useQueryClient()
  const key = ['house-bills', HOUSE.id, user?.uid] as const
  const query = useQuery({
    queryKey: [...key, month],
    enabled: !!user,
    refetchInterval: 15_000,
    queryFn: async () =>
      monthlyBillRecord
        .array()
        .parse(await memberRequest('list-bills', { month }, user ?? undefined)),
  })
  const save = useMutation({
    mutationFn: async (bill: Bill | BillDraft) => {
      if (!user) throw new Error('Entre na sua conta.')
      await memberRequest('save-bill', { bill }, user)
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key })
    },
  })
  const payment = useMutation({
    mutationFn: async (data: {
      billId: string
      targetId: string
      paid: boolean
    }) => {
      if (!user) throw new Error('Entre na sua conta.')
      await memberRequest('set-bill-payment', { ...data, month }, user)
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [...key, month] })
    },
  })
  return { query, save, payment }
}
