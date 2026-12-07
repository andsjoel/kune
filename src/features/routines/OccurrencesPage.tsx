import { useState } from 'react'
import { useSearchParams } from 'react-router'
import {
  CalendarClock,
  Check,
  ChevronRight,
  ListChecks,
  Wrench,
} from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { Select } from '@/components/ui/Select'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { type Occurrence } from './planning-schema'
import { currentHouseDate, monday, shiftDay } from './scale'
import { useScale } from './use-scale'

const weekday = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  timeZone: 'UTC',
})
const fullDate = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'full',
  timeZone: 'UTC',
})
const shortDate = (date: string) => date.slice(5).split('-').reverse().join('/')
export function OccurrencesPage() {
  const [params] = useSearchParams()
  const [scope, setScope] = useState<'house' | 'mine'>(() =>
    params.get('view') === 'all' ? 'house' : 'mine',
  )
  const [memberId, setMemberId] = useState('')
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const { query: directory } = useHouseDirectory()
  const { query, user, mutate, busy } = useScale('all')
  const header = <PageHeader title="Tarefas" />
  if (!user)
    return (
      <>
        {header}
        <TaskCards />
        <p className="muted mt-4">Entre para consultar as tarefas da casa.</p>
      </>
    )
  if (query.isPending || directory.isPending)
    return (
      <>
        {header}
        <TaskCards />
        <LoadingState />
      </>
    )
  if (query.isError || directory.isError)
    return (
      <>
        {header}
        <TaskCards />
        <ErrorState
          onRetry={() => {
            void query.refetch()
            void directory.refetch()
          }}
        />
      </>
    )

  const uid = user.uid
  const { members, groups, areas } = directory.data
  const { tasks } = query.data
  const isMine = (task: Occurrence) =>
    task.assignee === uid ||
    Boolean(task.groupId && task.eligibility.includes(uid))
  const displayed = tasks.filter((task) =>
    memberId
      ? task.assignee === memberId ||
        Boolean(task.groupId && task.eligibility.includes(memberId))
      : scope === 'house' || isMine(task),
  )
  const today = currentHouseDate()
  async function run(action: string, data?: object) {
    setError('')
    try {
      await mutate({ action, data })
      if (action === 'complete-occurrence') setSelectedId('')
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Não foi possível concluir.',
      )
    }
  }
  function responsible(task: Occurrence) {
    if (task.assignee)
      return (
        members.find(({ id }) => id === task.assignee)?.name ?? 'Responsável'
      )
    if (task.groupId)
      return (
        groups.find(({ id }) => id === task.groupId)?.name ?? 'Núcleo familiar'
      )
    return task.volunteer
      ? 'Disponível para voluntário'
      : 'Sem responsável elegível'
  }
  const horizon = shiftDay(today, 6)
  const overdue = displayed.filter((task) => task.date < today && !task.done)
  const upcoming = displayed.filter(
    (task) => task.date >= today && task.date <= horizon,
  )
  const history = displayed.filter((task) => task.date < today && task.done)
  const later = displayed.filter((task) => task.date > horizon)
  function renderDays(tasksForAgenda: Occurrence[]) {
    const sections = new Map<string, Occurrence[]>()
    for (const task of [...tasksForAgenda].sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        Number(a.done) - Number(b.done) ||
        (a.time || '24:00').localeCompare(b.time || '24:00') ||
        a.name.localeCompare(b.name, 'pt-BR'),
    )) {
      const group = sections.get(task.date) ?? []
      group.push(task)
      sections.set(task.date, group)
    }
    return [...sections].map(([date, items]) => (
      <section className="agenda-day" key={date}>
        <h3 className="agenda-heading">
          {date === today
            ? 'Hoje'
            : date === shiftDay(today, 1)
              ? 'Amanhã'
              : weekday.format(new Date(date + 'T12:00:00Z'))}
          <time dateTime={date}>{shortDate(date)}</time>
        </h3>
        <ul className="card agenda-list">
          {items.map((task) => {
            const member = members.find((item) => item.id === task.assignee)
            const area = areas.find((item) => item.id === task.areaId)
            const time = task.time
              ? (task.timeMode === 'deadline' ? 'Até ' : '') + task.time
              : ''
            const claimable =
              task.volunteer && !task.assignee && task.eligibility.includes(uid)
            const action = task.done
              ? null
              : isMine(task)
                ? 'complete-occurrence'
                : claimable
                  ? 'claim-occurrence'
                  : null
            return (
              <li key={task.id}>
                <Dialog
                  title={task.name}
                  open={selectedId === task.id}
                  onOpenChange={(open) => {
                    if (!busy) {
                      setError('')
                      setSelectedId(open ? task.id : '')
                    }
                  }}
                  trigger={
                    <button
                      type="button"
                      className="agenda-row"
                      data-done={task.done}
                    >
                      <span
                        className="agenda-state"
                        data-done={task.done}
                        aria-hidden="true"
                      >
                        {task.done ? (
                          <Check size={16} />
                        ) : (
                          <ListChecks size={17} />
                        )}
                      </span>
                      <span className="agenda-copy">
                        <strong>{task.name}</strong>
                        <small className="muted">
                          {[
                            time,
                            area?.name,
                            task.done ? 'Concluída' : undefined,
                          ]
                            .filter(Boolean)
                            .join(' · ') || responsible(task)}
                        </small>
                      </span>
                      {member && (
                        <MemberAvatar name={member.name} src={member.avatar} />
                      )}
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  }
                >
                  <dl className="agenda-details">
                    <div>
                      <dt>Data</dt>
                      <dd>
                        {fullDate.format(new Date(task.date + 'T12:00:00Z'))}
                      </dd>
                    </div>
                    <div>
                      <dt>Horário</dt>
                      <dd>{time || 'Sem horário definido'}</dd>
                    </div>
                    {area && (
                      <div>
                        <dt>Ambiente</dt>
                        <dd>{area.name}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Responsável</dt>
                      <dd>{responsible(task)}</dd>
                    </div>
                    <div>
                      <dt>Peso</dt>
                      <dd>{task.weight}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>{task.done ? 'Concluída' : 'Pendente'}</dd>
                    </div>
                  </dl>
                  {error && (
                    <p className="field-error" role="alert">
                      {error}
                    </p>
                  )}
                  {action && (
                    <div className="form-actions">
                      <Button
                        disabled={busy}
                        onClick={() =>
                          void run(action, {
                            id: task.id,
                            week: monday(task.date),
                          })
                        }
                      >
                        {action === 'complete-occurrence'
                          ? 'Concluir tarefa'
                          : 'Assumir tarefa'}
                      </Button>
                    </div>
                  )}
                </Dialog>
              </li>
            )
          })}
        </ul>
      </section>
    ))
  }
  return (
    <>
      {header}
      <div className="profile-links">
        <TaskCards />
        <nav
          className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-2"
          aria-label="Exibição das tarefas"
        >
          <Button
            variant={!memberId && scope === 'mine' ? 'primary' : 'outline'}
            aria-pressed={!memberId && scope === 'mine'}
            onClick={() => {
              setMemberId('')
              setScope('mine')
            }}
          >
            Minhas
          </Button>
          <Button
            variant={!memberId && scope === 'house' ? 'primary' : 'outline'}
            aria-pressed={!memberId && scope === 'house'}
            onClick={() => {
              setMemberId('')
              setScope('house')
            }}
          >
            Todas
          </Button>
          <Select
            aria-label="Filtrar por morador"
            value={memberId}
            onValueChange={setMemberId}
            options={[
              { value: '', label: 'Selecione' },
              ...members.map(({ id, name, avatar }) => ({
                value: id,
                label: name,
                leading: <MemberAvatar name={name} src={avatar} decorative />,
              })),
            ]}
          />
        </nav>
        {!displayed.length && (
          <EmptyState
            title={
              tasks.length
                ? 'Nenhuma tarefa neste filtro.'
                : 'Nenhuma tarefa cadastrada'
            }
            description={
              tasks.length
                ? 'Selecione outro filtro para ver as tarefas.'
                : 'Abra Rotinas para adicionar uma tarefa única ou recorrente.'
            }
          />
        )}

        {!!overdue.length && (
          <section className="agenda-section">
            <h2 className="agenda-section-title text-error">Atrasadas</h2>
            {renderDays(overdue)}
          </section>
        )}
        {!!displayed.length && (
          <section className="agenda-section">
            <h2 className="agenda-section-title">Próximos 7 dias</h2>
            {upcoming.length ? (
              renderDays(upcoming)
            ) : (
              <EmptyState title="Nenhuma tarefa nos próximos 7 dias." />
            )}
          </section>
        )}
        {!!later.length && (
          <details className="card agenda-disclosure">
            <summary>
              Mais adiante <span className="muted">{later.length}</span>
            </summary>
            {renderDays(later)}
          </details>
        )}
        {!!history.length && (
          <details className="card agenda-disclosure">
            <summary>
              Histórico <span className="muted">{history.length}</span>
            </summary>
            {renderDays(history)}
          </details>
        )}
      </div>
    </>
  )
}

function TaskCards() {
  return (
    <nav
      className="grid grid-cols-2 gap-2 task-shortcuts"
      aria-label="Planejamento de tarefas"
    >
      <ShortcutCard
        to="/tasks/services"
        title="Serviços"
        icon={Wrench}
        layout="row"
      />
      <ShortcutCard
        to="/tasks/routines"
        title="Rotinas"
        icon={CalendarClock}
        tone="blue"
        layout="row"
      />
    </nav>
  )
}
