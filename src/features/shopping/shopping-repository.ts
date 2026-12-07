import type { ShoppingItem } from '@/types/domain'

export interface ShoppingRepository {
  list(householdId: string): Promise<ShoppingItem[]>
  toggle(householdId: string, id: string): Promise<void>
  add(householdId: string, item: ShoppingItem): Promise<void>
}
