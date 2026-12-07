import {
  CalendarDays,
  ListChecks,
  Megaphone,
  ShoppingBasket,
  Wallet,
  Zap,
} from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { useSession } from '@/features/auth/session-context'
import { EventList } from '@/features/calendar/EventList'
import { AnnouncementList } from '@/features/community/AnnouncementList'
import { getMonthlyExpenses } from '@/features/finances/expenses'
import { TaskList } from '@/features/routines/TaskList'
import { useTasks } from '@/features/routines/use-tasks'
import { useShopping } from '@/features/shopping/use-shopping'
import { formatDate, formatMoney, greeting } from '@/lib/format'
import { announcements, upcomingEvents } from '@/mocks/fixtures'
import { HouseProgress } from './HouseProgress'
import { QuickActions } from './QuickActions'

function FinanceSummary({ now }: { now: Date }) {
  const { total, paid, pending } = getMonthlyExpenses(now)
  const next = pending.find(
    (expense) =>
      new Date(expense.dueAt).getTime() >=
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(),
  )
  return (
    <section className="card">
      <SectionHeader
        title="Finanças do mês"
        icon={Wallet}
        tone="blue"
        to="/finances"
      />
      <dl className="finance-summary">
        <div>
          <dt>Previsto</dt>
          <dd>{formatMoney(total)}</dd>
        </div>
        <div>
          <dt>Já pago</dt>
          <dd>{formatMoney(paid)}</dd>
        </div>
      </dl>
      <p className="summary-note">
        {next ? (
          <>
            Próxima conta{' '}
            <strong>
              {next.title} · {formatDate(new Date(next.dueAt), 'dd/MM')}
            </strong>
          </>
        ) : (
          <>
            Contas em aberto <strong>{pending.length}</strong>
          </>
        )}
      </p>
    </section>
  )
}

function ShoppingSummary() {
  const { query, pending } = useShopping()
  const priority = pending.filter((item) => item.priority)
  return (
    <section className="card">
      <SectionHeader
        title="Lista de compras"
        icon={ShoppingBasket}
        tone="yellow"
        to="/shopping"
      />
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState onRetry={query.refetch} />
      ) : (
        <>
          <p className="shopping-count">
            <strong>{pending.length}</strong>{' '}
            {pending.length === 1 ? 'item pendente' : 'itens pendentes'}
          </p>
          {priority.length ? (
            <ul className="summary-tags" aria-label="Prioridades">
              {priority.slice(0, 3).map((item) => (
                <li className="badge" data-tone="yellow" key={item.id}>
                  {item.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted text-sm">
              {pending.length
                ? 'Sem itens prioritários.'
                : 'A lista está em dia.'}
            </p>
          )}
        </>
      )}
    </section>
  )
}

export function DashboardPage() {
  const now = new Date()
  const { household, user } = useSession()
  const { query, tasks, mine, done, complete } = useTasks(now)
  return (
    <>
      <PageHeader title={`${greeting(now)}, ${user.name.split(' ')[0]}!`}>
        <p className="eyebrow dashboard-date">
          <CalendarDays size={16} />
          {formatDate(now)} <span aria-hidden="true">·</span> {household.name}
        </p>
        <span className="demo-badge">Sessão demonstrativa</span>
      </PageHeader>
      <HouseProgress
        tasks={tasks}
        done={done}
        loading={query.isPending}
        error={query.isError}
        onRetry={query.refetch}
      />
      <div className="dashboard-grid">
        <section className="card">
          <SectionHeader
            title="Minhas tarefas"
            icon={ListChecks}
            tone="green"
            to="/tasks"
          />
          {query.isPending ? (
            <LoadingState />
          ) : query.isError ? (
            <ErrorState onRetry={query.refetch} />
          ) : mine.length ? (
            <TaskList
              tasks={mine.slice(0, 4)}
              onComplete={complete.mutate}
              pendingId={complete.isPending ? complete.variables : undefined}
            />
          ) : (
            <EmptyState
              title="Nenhuma tarefa atribuída"
              description="Você pode adicionar uma tarefa ou ver as rotinas de toda a casa."
            />
          )}
        </section>
        <section className="card">
          <SectionHeader title="Ações rápidas" icon={Zap} tone="yellow" />
          <QuickActions now={now} />
        </section>
        <FinanceSummary now={now} />
        <ShoppingSummary />
        <section className="card">
          <SectionHeader
            title="Próximos eventos"
            icon={CalendarDays}
            tone="purple"
            to="/calendar"
          />
          <EventList events={upcomingEvents(now).slice(0, 2)} />
        </section>
        <section className="card">
          <SectionHeader
            title="Mural da casa"
            icon={Megaphone}
            tone="coral"
            to="/community"
          />
          <AnnouncementList announcements={announcements} />
        </section>
      </div>
    </>
  )
}
