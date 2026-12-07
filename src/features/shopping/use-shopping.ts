import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useSession } from '@/features/auth/session-context'
import { shoppingList } from '@/mocks/fixtures'
import { shoppingRepository } from '@/services/repositories'

export function useShopping() {
  const { household } = useSession()
  const key = ['households', household.id, 'shopping'] as const
  const client = useQueryClient()
  const query = useQuery({
    queryKey: key,
    queryFn: () => shoppingRepository.list(household.id),
  })
  const toggle = useMutation({
    mutationFn: (id: string) => shoppingRepository.toggle(household.id, id),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
    onError: () =>
      toast.error('Não foi possível atualizar o item. Tente novamente.'),
  })
  const add = useMutation({
    mutationFn: (item: { title: string; category: string; amount: string }) =>
      shoppingRepository.add(household.id, {
        ...item,
        id: crypto.randomUUID(),
        householdId: household.id,
        listId: shoppingList.id,
        priority: false,
        purchased: false,
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key })
      toast.success('Item adicionado à lista.')
    },
    onError: () =>
      toast.error('Não foi possível adicionar o item. Tente novamente.'),
  })
  const items = query.data ?? []
  return {
    query,
    pending: items.filter((item) => !item.purchased),
    purchased: items.filter((item) => item.purchased),
    add,
    toggle,
  }
}
