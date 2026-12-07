import { billAllocation, type BillDraft } from './bill-schema.ts'
import { formatMoney } from '../../lib/format.ts'

export function divideBill({
  cents,
  shares,
}: Pick<BillDraft, 'cents' | 'shares'>) {
  if (!shares.length) return []
  const { fixedTotal, automaticCount } = billAllocation(shares)
  const automaticCents = automaticCount
    ? Math.ceil(Math.max(0, cents - fixedTotal) / automaticCount)
    : 0
  return shares.map((share) => ({
    ...share,
    cents: share.fixedCents ?? automaticCents,
  }))
}

export function divisionSummary(portions: ReturnType<typeof divideBill>) {
  if (!portions.length) return ''
  return portions.every(({ cents }) => cents === portions[0].cents)
    ? `${portions.length} × ${formatMoney(portions[0].cents)}`
    : `${portions.length} cotas`
}
