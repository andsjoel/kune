import { Select } from '@/components/ui/Select'
import { useState } from 'react'
import { ListChecks, Plus } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { areas } from '@/mocks/fixtures'
import { AddTask } from './AddTask'
import { TaskList } from './TaskList'
import { useTasks } from './use-tasks'
import { AddWorkspaceTask } from './AddWorkspaceTask'

export function RoutinesPage() {
  const [scope, setScope] = useState('all')
  const [status, setStatus] = useState('all')
  const [area, setArea] = useState('all')
  const { query, tasks, mine, houseTasks, done, complete, house, demo } =
    useTasks()
  const visible = (
    scope === 'mine' ? mine : scope === 'house' ? houseTasks : tasks
  ).filter(
    (task) =>
      (status === 'all' || Boolean(task.completedAt) === (status === 'done')) &&
      (area === 'all' || task.areaId === area),
  )

  return (
    <>
      <PageHeader title={demo ? 'Rotinas' : 'Tarefas'} backTo="/">
        {query.isSuccess &&
          (demo ? (
            <AddTask
              trigger={
                <Button>
                  <Plus size={19} />
                  Adicionar tarefa
                </Button>
              }
            />
          ) : (
            <AddWorkspaceTask />
          ))}
      </PageHeader>
      <section className="card">
        <SectionHeader
          title={demo ? 'Tarefas de hoje' : 'Lista de tarefas'}
          icon={ListChecks}
          tone="green"
        />
        {query.isPending ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState onRetry={query.refetch} />
        ) : (
          <>
            <p className="muted mb-2">
              {done} de {tasks.length} concluídas
            </p>
            <Progress
              value={tasks.length ? Math.round((done / tasks.length) * 100) : 0}
              label={demo ? 'Progresso de hoje' : 'Progresso das tarefas'}
            />
            <div className="filters">
              <label>
                Responsabilidade
                <Select
                  value={scope}
                  onValueChange={setScope}
                  options={[
                    { value: 'all', label: 'Todas' },
                    { value: 'house', label: 'Tarefas da casa' },
                    { value: 'mine', label: 'Minhas tarefas' },
                  ]}
                />
              </label>
              <label>
                Status
                <Select
                  value={status}
                  onValueChange={setStatus}
                  options={[
                    { value: 'all', label: 'Todas' },
                    { value: 'pending', label: 'Pendentes' },
                    { value: 'done', label: 'Conclu?das' },
                  ]}
                />
              </label>
              <label>
                Ambiente
                <Select
                  value={area}
                  onValueChange={setArea}
                  options={[
                    { value: 'all', label: 'Todos' },
                    ...(demo ? areas : (house?.areas ?? [])).map(
                      ({ id, name }) => ({ value: id, label: name }),
                    ),
                  ]}
                />
              </label>
            </div>
            <TaskList
              tasks={visible}
              onComplete={complete.mutate}
              pendingId={complete.isPending ? complete.variables : undefined}
              areaNames={demo ? undefined : (house?.areas ?? [])}
              memberNames={demo ? undefined : (house?.members ?? [])}
              emptyMessage="Nenhuma tarefa encontrada."
            />
          </>
        )}
      </section>
    </>
  )
}
