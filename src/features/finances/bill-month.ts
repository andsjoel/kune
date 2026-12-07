import type { BillDraft } from './bill-schema.js'

const dayMs = 86_400_000
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function billOccurrencesInMonth(
  { frequency, dueDate }: BillDraft,
  month: string,
) {
  const start = Date.parse(month + 'T00:00:00Z')
  const next = new Date(start)
  next.setUTCMonth(next.getUTCMonth() + 1)
  const end = next.getTime()
  if (frequency === 'monthly') return 1
  if (frequency === 'yearly')
    return dueDate &&
      'month' in dueDate &&
      dueDate.month === new Date(start).getUTCMonth() + 1
      ? 1
      : 0
  if (frequency === 'once' && dueDate && 'date' in dueDate)
    return dueDate.date.slice(0, 7) === month.slice(0, 7) ? 1 : 0
  if (frequency === 'weekly' && dueDate && 'weekday' in dueDate) {
    const offset =
      (weekdays.indexOf(dueDate.weekday) - new Date(start).getUTCDay() + 7) % 7
    return Math.ceil(((end - start) / dayMs - offset) / 7)
  }
  if (frequency === 'biweekly' && dueDate && 'date' in dueDate) {
    const anchor = Date.parse(dueDate.date + 'T00:00:00Z')
    const first =
      anchor +
      Math.max(0, Math.ceil((start - anchor) / (14 * dayMs))) * 14 * dayMs
    return Math.max(0, Math.ceil((end - first) / (14 * dayMs)))
  }
  return 0
}
