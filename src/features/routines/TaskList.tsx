import { Check, Clock3 } from 'lucide-react'
import { motion } from 'motion/react'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { EmptyState } from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/lib/format'
import { areas, members } from '@/mocks/fixtures'
import type { Task } from '@/types/domain'

export function TaskList({
  tasks,
  onComplete,
  pendingId,
  emptyMessage,
  areaNames = areas,
  memberNames = members,
}: {
  tasks: Task[]
  onComplete: (id: string) => void
  pendingId?: string
  emptyMessage?: string
  areaNames?: { id: string; name: string }[]
  memberNames?: { id: string; name: string }[]
}) {
  if (!tasks.length)
    return (
      <EmptyState
        title={emptyMessage ?? 'Nenhuma tarefa por aqui'}
        description={
          emptyMessage
            ? undefined
            : 'Experimente outro filtro ou adicione uma tarefa.'
        }
      />
    )
  return (
    <ul className="task-list">
      {tasks.map((task) => {
        const area = areaNames.find(({ id }) => id === task.areaId)
        const assignment = task.assignment
        const member =
          assignment.kind === 'member'
            ? memberNames.find(({ id }) => id === assignment.memberId)
            : undefined
        return (
          <motion.li
            layout="position"
            key={task.id}
            className="task-row"
            data-done={!!task.completedAt}
          >
            <Button
              className="task-check"
              variant="outline"
              size="icon"
              disabled={!!task.completedAt || !!pendingId}
              aria-label={
                task.completedAt
                  ? task.title + ' concluída'
                  : 'Concluir ' + task.title
              }
              onClick={() => onComplete(task.id)}
            >
              <Check size={17} />
            </Button>
            <div className="task-copy">
              <p className="card-title">{task.title}</p>
              <p className="task-meta">
                <span>{area?.name ?? 'Casa'}</span>
                <span>
                  <Clock3 size={13} />
                  <time dateTime={task.dueAt}>
                    {formatDate(new Date(task.dueAt), 'dd/MM · HH:mm')}
                  </time>
                </span>
              </p>
            </div>
            {member && (
              <span className="task-assignee">
                <MemberAvatar name={member.name} tone="purple" />
              </span>
            )}
            <span
              className="badge"
              data-tone={task.completedAt ? 'green' : 'neutral'}
            >
              {task.completedAt ? 'Concluída' : 'Pendente'}
            </span>
          </motion.li>
        )
      })}
    </ul>
  )
}
