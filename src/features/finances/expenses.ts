import { expensesForMonth } from '@/mocks/fixtures'

export function getMonthlyExpenses(now: Date) {
  const expenses = expensesForMonth(now)
  const total = expenses.reduce((sum, expense) => sum + expense.cents, 0)
  const paid = expenses.reduce(
    (sum, expense) => sum + (expense.paid ? expense.cents : 0),
    0,
  )
  const pending = expenses
    .filter((expense) => !expense.paid)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  return { expenses, total, paid, pending }
}
