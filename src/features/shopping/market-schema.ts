import { z } from 'zod'

export const marketUnits = { un: 'un.', kg: 'kg', L: 'L' } as const
export const stockLabels = {
  available: 'Tem',
  low: 'Acabando',
  empty: 'Acabou',
  missing: 'Não tem',
  planned: 'Para comprar',
} as const

const id = z.string().regex(/^[\w-]{1,128}$/)
const product = z.object({
  name: z.string().trim().min(1, 'Informe o nome do produto.').max(100),
  category: z.string().trim().min(1, 'Escolha uma categoria.').max(64),
  unit: z.enum(['un', 'kg', 'L']),
})
const stock = z.enum(['available', 'low', 'empty', 'missing'])
const quantity = z.number().int().min(1).max(1_000_000)
const price = z.number().int().min(0).max(9_999_999).nullable()
const listItem = product.extend({
  id,
  reason: z.enum(['low', 'empty', 'missing', 'planned']),
})
const pantryItem = product.extend({
  id,
  status: stock.exclude(['missing']),
  quantity: z.number().int().positive(),
})
const tripItem = product.extend({
  id,
  sourceId: id.optional(),
  quantity,
  price,
  pickedBy: id,
})
const trip = z.object({
  id,
  startedAt: z.iso.datetime(),
  items: z.array(tripItem),
})
export const shoppingState = z.object({
  revision: z.number().int().nonnegative(),
  list: z.array(listItem),
  pantry: z.array(pantryItem),
  trip: trip.nullable(),
})
export const purchaseReceipt = trip.extend({
  completedAt: z.iso.datetime(),
  finalizedBy: id,
})
const tripId = { tripId: id }
export const shoppingCommand = z.discriminatedUnion('type', [
  z.object({ type: z.literal('add-list'), product }),
  z.object({ type: z.literal('remove-list'), id }),
  z.object({
    type: z.literal('stock'),
    id,
    status: stock.exclude(['missing']),
  }),
  z.object({ type: z.literal('start'), id }),
  z.object({ type: z.literal('pick'), ...tripId, id, sourceId: id }),
  z.object({ type: z.literal('add-picked'), ...tripId, id, product }),
  z.object({
    type: z.literal('quantity'),
    ...tripId,
    id,
    delta: z.number().int().min(-1_000_000).max(1_000_000),
  }),
  z.object({ type: z.literal('price'), ...tripId, id, price }),
  z.object({ type: z.literal('remove-picked'), ...tripId, id }),
  z.object({ type: z.literal('finish'), ...tripId }),
  z.object({ type: z.literal('cancel'), ...tripId }),
])

export type Product = z.infer<typeof product>
export type ShoppingState = z.infer<typeof shoppingState>
export type ShoppingCommand = z.infer<typeof shoppingCommand>
export type TripItem = z.infer<typeof tripItem>
export type PurchaseReceipt = z.infer<typeof purchaseReceipt>
