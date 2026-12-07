import { HeartHandshake, House, Sparkles } from 'lucide-react'
import { AvatarGroup } from '@/components/common/MemberAvatar'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { Progress } from '@/components/ui/Progress'
import { members } from '@/mocks/fixtures'
import type { Task } from '@/types/domain'

export function HouseProgress({
  tasks,
  done,
  loading,
  error,
  onRetry,
}: {
  tasks: Task[]
  done: number
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const percentage = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const names = members
    .filter((member) =>
      tasks.some(
        ({ assignment }) =>
          assignment.kind === 'member' && assignment.memberId === member.id,
      ),
    )
    .map(({ name }) => name)

  return (
    <section className="hero card" aria-labelledby="house-progress">
      <div className="hero-decoration" aria-hidden="true">
        <House />
        <HeartHandshake />
        <Sparkles />
      </div>
      <div className="hero-body">
        <p className="hero-kicker">
          <span />
          <span>Hoje na casa</span>
        </p>
        <h2 id="house-progress">Progresso das tarefas</h2>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState onRetry={onRetry} />
        ) : (
          <div className="hero-progress">
            <div className="hero-progress-label">
              <span>
                <strong>
                  {done} de {tasks.length}
                </strong>{' '}
                tarefas concluídas
              </span>
              <strong>{percentage}%</strong>
            </div>
            <Progress value={percentage} label="Progresso da casa" />
          </div>
        )}
      </div>
      {!loading && !error && names.length > 0 && (
        <div className="hero-team">
          <AvatarGroup names={names} />
        </div>
      )}
    </section>
  )
}
