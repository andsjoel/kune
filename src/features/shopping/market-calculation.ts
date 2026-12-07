import type { TripItem } from './market-schema.js'

export function normalizeProduct(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

export function marketTotal(items: Pick<TripItem, 'price' | 'quantity'>[]) {
  return items.reduce(
    (sum, { price, quantity }) =>
      sum + Math.round(((price ?? 0) * quantity) / 1000),
    0,
  )
}
