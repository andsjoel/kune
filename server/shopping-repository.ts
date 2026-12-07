import { createHash } from 'node:crypto'
import type { Firestore } from '@google-cloud/firestore'
import { HOUSE } from '../src/config/house.js'
import {
  purchaseReceipt,
  shoppingState,
  type Product,
  type ShoppingCommand,
  type ShoppingState,
  type TripItem,
} from '../src/features/shopping/market-schema.js'
import { normalizeProduct } from '../src/features/shopping/market-calculation.js'
import { AccessError } from './access-error.js'

const empty: ShoppingState = { revision: 0, list: [], pantry: [], trip: null }
const readState = (data: unknown) =>
  data ? shoppingState.parse(data) : structuredClone(empty)
const unitStep = (item: Product) => (item.unit === 'un' ? 1000 : 1)
const productId = ({ name, unit }: Product) =>
  createHash('sha256')
    .update(normalizeProduct(name) + ':' + unit)
    .digest('hex')

export function shoppingRepository(db: Firestore) {
  const house = db.collection('houses').doc(HOUSE.id)
  const workspace = house.collection('shopping').doc('workspace')
  const receipts = house.collection('shoppingReceipts')

  return {
    async read() {
      return readState((await workspace.get()).data())
    },
    watch(
      next: (state: ShoppingState) => void,
      onError: (error: unknown) => void,
    ) {
      return workspace.onSnapshot((snapshot) => {
        try {
          next(readState(snapshot.data()))
        } catch (error) {
          onError(error)
        }
      }, onError)
    },
    async history() {
      const snapshot = await receipts.orderBy('completedAt', 'desc').get()
      return snapshot.docs.map((doc) => purchaseReceipt.parse(doc.data()))
    },
    async execute(command: ShoppingCommand, uid: string) {
      return db.runTransaction(async (tx) => {
        const state = readState((await tx.get(workspace)).data())
        const trip = state.trip
        const now = new Date().toISOString()
        const addToList = (
          product: Product,
          reason: ShoppingState['list'][number]['reason'],
        ) => {
          const id = productId(product)
          state.list = [
            ...state.list.filter((item) => item.id !== id),
            {
              name: product.name,
              category: product.category,
              unit: product.unit,
              id,
              reason,
            },
          ]
        }
        const pick = (
          product: Product,
          id: string,
          sourceId?: string,
        ): TripItem => ({
          name: product.name,
          category: product.category,
          unit: product.unit,
          id,
          quantity: 1000,
          price: null,
          pickedBy: uid,
          ...(sourceId ? { sourceId } : {}),
        })

        switch (command.type) {
          case 'add-list': {
            const id = productId(command.product)
            if (state.list.some((item) => item.id === id)) return state
            const status = state.pantry.find((item) => item.id === id)?.status
            addToList(
              command.product,
              status === 'low' || status === 'empty'
                ? status
                : status === 'available'
                  ? 'planned'
                  : 'missing',
            )
            break
          }
          case 'remove-list':
            state.list = state.list.filter(({ id }) => id !== command.id)
            break
          case 'stock': {
            const item = state.pantry.find(({ id }) => id === command.id)
            if (!item)
              throw new AccessError(404, 'Produto não encontrado na despensa.')
            item.status = command.status
            if (command.status === 'available')
              state.list = state.list.filter(
                ({ id, reason }) => id !== item.id || reason === 'planned',
              )
            else addToList(item, command.status)
            break
          }
          case 'start':
            if (trip) return state
            state.trip = { id: command.id, startedAt: now, items: [] }
            break
          default: {
            if (!trip || trip.id !== command.tripId) {
              if (
                command.type === 'finish' &&
                (await tx.get(receipts.doc(command.tripId))).exists
              )
                return state
              throw new AccessError(
                409,
                'A compra já foi encerrada. Abra a compra atual.',
              )
            }
            if (command.type === 'cancel') {
              if (trip.items.length)
                throw new AccessError(
                  409,
                  'Remova os itens pegos antes de cancelar a compra.',
                )
              state.trip = null
            } else if (command.type === 'finish') {
              if (!trip.items.length)
                throw new AccessError(
                  400,
                  'Pegue pelo menos um item para finalizar.',
                )
              const pantry = new Map(
                state.pantry.map((item) => [item.id, item]),
              )
              const purchased = new Set<string>()
              for (const item of trip.items) {
                const id = productId(item)
                const before = pantry.get(id)
                pantry.set(id, {
                  id,
                  name: item.name,
                  category: item.category,
                  unit: item.unit,
                  status: 'available',
                  quantity: (before?.quantity ?? 0) + item.quantity,
                })
                purchased.add(id)
              }
              state.pantry = [...pantry.values()]
              state.list = state.list.filter(({ id }) => !purchased.has(id))
              state.trip = null
              tx.create(receipts.doc(trip.id), {
                ...trip,
                completedAt: now,
                finalizedBy: uid,
              })
            } else if (
              command.type === 'pick' ||
              command.type === 'add-picked'
            ) {
              if (
                trip.items.some(
                  ({ id, sourceId }) =>
                    id === command.id ||
                    (command.type === 'pick' && sourceId === command.sourceId),
                )
              )
                return state
              const product =
                command.type === 'pick'
                  ? state.list.find(({ id }) => id === command.sourceId)
                  : command.product
              if (!product) throw new AccessError(404, 'O item saiu da lista.')
              const matching = productId(product)
              const sourceId =
                command.type === 'pick'
                  ? command.sourceId
                  : state.list.some(({ id }) => id === matching) &&
                      !trip.items.some((item) => item.sourceId === matching)
                    ? matching
                    : undefined
              trip.items.push(pick(product, command.id, sourceId))
            } else {
              const item = trip.items.find(({ id }) => id === command.id)
              if (!item) throw new AccessError(404, 'O item saiu do carrinho.')
              if (command.type === 'quantity') {
                if (item.unit === 'un' && command.delta % 1000)
                  throw new AccessError(
                    400,
                    'Informe uma quantidade inteira para itens por unidade.',
                  )
                item.quantity = Math.min(
                  1_000_000,
                  Math.max(unitStep(item), item.quantity + command.delta),
                )
              } else if (command.type === 'price') item.price = command.price
              else trip.items = trip.items.filter(({ id }) => id !== command.id)
            }
          }
        }
        state.revision += 1
        tx.set(workspace, state)
        return state
      })
    },
  }
}
