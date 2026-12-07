import { House, ListChecks, UserRound } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { useTasks } from '@/features/routines/use-tasks'
import { TaskList } from '@/features/routines/TaskList'
import { currentHouseDate, useScale } from '@/features/routines/use-scale'
import { Link } from 'react-router'
import { useSetup } from './use-setup'

const shortcuts = [
  {
    to: '/settings',
    title: 'Perfil',
    icon: UserRound,
    tone: 'purple',
  },
  {
    to: '/house',
    title: 'Casa',
    description: 'Gestão',
    icon: House,
    tone: 'green',
  },
  { to: '/tasks', title: 'Tarefas', icon: ListChecks, tone: 'blue' },
]

export function WorkspaceDashboard() {
  const { query: setup } = useSetup()
  const { query, mine, houseTasks, complete, house, demo } = useTasks()
  const pendingId = complete.isPending ? complete.variables : undefined
  const scale = useScale('all')
  const upcoming =
    scale.query.data?.tasks.filter(
      (task) =>
        !task.done &&
        (task.assignee === scale.user?.uid ||
          Boolean(
            task.groupId &&
            scale.user &&
            task.eligibility.includes(scale.user.uid),
          )),
    ) ?? []
  const today = currentHouseDate()
  const pendingMine = mine.filter((task) => !task.completedAt)
  const pendingHouse = houseTasks.filter((task) => !task.completedAt)
  const nextDay = [
    ...upcoming.map((task) => task.date),
    ...[...pendingMine, ...pendingHouse].map((task) =>
      currentHouseDate(new Date(task.dueAt)),
    ),
  ]
    .filter((date) => date >= today)
    .sort()[0]
  const nextOccurrences = upcoming.filter((task) => task.date === nextDay)
  const nextMine = pendingMine.filter(
    (task) => currentHouseDate(new Date(task.dueAt)) === nextDay,
  )
  const nextHouse = pendingHouse.filter(
    (task) => currentHouseDate(new Date(task.dueAt)) === nextDay,
  )

  return (
    <div className="home-dashboard">
      <PageHeader title="Início" />
      <nav className="shortcut-grid home-shortcuts" aria-label="Atalhos">
        {shortcuts.map((shortcut) => (
          <ShortcutCard key={shortcut.to} {...shortcut} />
        ))}
      </nav>
      {query.isPending ||
      setup.isPending ||
      (scale.user && scale.query.isPending) ? (
        <LoadingState />
      ) : setup.isError ? (
        <ErrorState onRetry={setup.refetch} />
      ) : query.isError ? (
        <ErrorState onRetry={query.refetch} />
      ) : scale.query.isError ? (
        <ErrorState onRetry={scale.query.refetch} />
      ) : (
        <div className="dashboard-tasks">
          <section className="card">
            <SectionHeader
              title="Minhas tarefas"
              icon={UserRound}
              tone="purple"
              to="/tasks"
            />
            {!!nextOccurrences.length && (
              <ul className="divided-list home-occurrences">
                {nextOccurrences.map((task) => (
                  <li key={task.id}>
                    <Link className="text-link home-task-link" to="/tasks">
                      <span className="min-w-0 wrap-anywhere">{task.name}</span>
                      <time className="muted" dateTime={task.date}>
                        {task.date.slice(5).split('-').reverse().join('/')}
                      </time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {(!nextOccurrences.length || !!nextMine.length) && (
              <TaskList
                tasks={nextMine}
                onComplete={complete.mutate}
                pendingId={pendingId}
                areaNames={demo ? undefined : (house?.areas ?? [])}
                memberNames={demo ? undefined : (house?.members ?? [])}
                emptyMessage="Você não tem tarefas pendentes."
              />
            )}
          </section>
          <section className="card">
            <SectionHeader
              title="Tarefas da casa"
              icon={House}
              tone="green"
              to="/tasks?view=all"
            />
            <TaskList
              tasks={nextHouse}
              onComplete={complete.mutate}
              pendingId={pendingId}
              areaNames={demo ? undefined : (house?.areas ?? [])}
              memberNames={demo ? undefined : (house?.members ?? [])}
              emptyMessage="Nenhuma tarefa da casa pendente."
            />
          </section>
        </div>
      )}
    </div>
  )
}
