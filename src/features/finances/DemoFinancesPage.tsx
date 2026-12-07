import { CalendarClock, Wallet } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { EXPENSE_SPLITS } from '@/config/categories'
import { formatDate, formatMoney } from '@/lib/format'
import { getMonthlyExpenses } from './expenses'

export function DemoFinancesPage() {
  const now = new Date()
  const { expenses, total, paid, pending } = getMonthlyExpenses(now)
  return (
    <>
      <PageHeader
        title="Finanças"
        description={
          'Despesas compartilhadas · ' + formatDate(now, "MMMM 'de' yyyy")
        }
      />
      <div className="stat-grid">
        {[
          ['Previsto', total],
          ['Pago', paid],
          ['Pendente', total - paid],
        ].map(([label, value]) => (
          <div className="card metric-card" key={label}>
            <p className="muted">{label}</p>
            <strong>{formatMoney(Number(value))}</strong>
          </div>
        ))}
      </div>
      <div className="two-columns mt-5">
        <section className="card">
          <SectionHeader
            title="Despesas compartilhadas"
            icon={Wallet}
            tone="blue"
          />
          <ul className="divided-list">
            {expenses.map((expense) => (
              <li key={expense.id}>
                <div>
                  <p className="card-title">{expense.title}</p>
                  <p className="muted text-xs">
                    {EXPENSE_SPLITS[expense.split]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatMoney(expense.cents)}</p>
                  <span
                    className="badge"
                    data-tone={expense.paid ? 'green' : 'blue'}
                  >
                    {expense.paid ? 'Paga' : 'Pendente'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <SectionHeader
            title="Contas em aberto"
            icon={CalendarClock}
            tone="blue"
          />
          <ul className="divided-list">
            {pending.map((expense) => (
              <li key={expense.id}>
                <div>
                  <p className="card-title">{expense.title}</p>
                  <p className="muted text-xs">
                    {formatDate(new Date(expense.dueAt), "d 'de' MMMM")}
                  </p>
                </div>
                <strong>{formatMoney(expense.cents)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
