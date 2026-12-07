import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { HOUSE } from '@/config/house'
import { useSession } from '@/features/auth/session-context'
import { useAuth } from '@/features/auth/auth-context'
import { useSetup } from '@/features/onboarding/use-setup'
import { LOCAL_USER } from '@/features/onboarding/setup-repository'
import { taskRepository } from '@/services/repositories'
import { workspaceTaskRepository } from './workspace-task-repository'

export function useTasks(now = new Date()) {
  const auth = useAuth()
  const owner = auth.user?.uid ?? LOCAL_USER
  const legacy = useSession()
  const setup = useSetup().query
  const demo = setup.data?.demo === true
  const house = setup.data?.house
  const id = demo ? legacy.household.id : (house?.id ?? HOUSE.id)
  const memberId = demo
    ? legacy.memberId
    : (house?.members.find((member) => member.userId === LOCAL_USER)?.id ??
      LOCAL_USER)
  const day = format(now, 'yyyy-MM-dd')
  const key = demo
    ? (['households', id, 'tasks', day] as const)
    : (['households', id, 'tasks', owner] as const)
  const client = useQueryClient()
  const repository = demo ? taskRepository : workspaceTaskRepository(owner)
  const query = useQuery({
    queryKey: key,
    queryFn: () => repository.list(id, day),
    enabled: setup.isSuccess,
  })
  const complete = useMutation({
    mutationFn: (taskId: string) => repository.complete(id, day, taskId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key })
      toast.success('Tarefa concluída!')
    },
    onError: () =>
      toast.error('Não foi possível concluir a tarefa. Tente novamente.'),
  })
  const add = useMutation({
    mutationFn: ({
      title,
      areaId,
      dueAt,
      shared = false,
    }: {
      title: string
      areaId: string
      dueAt?: string
      shared?: boolean
    }) => {
      const defaultDue = new Date(now)
      defaultDue.setHours(20, 0, 0, 0)
      return repository.add(id, day, {
        id: crypto.randomUUID(),
        householdId: id,
        title,
        areaId,
        dueAt: dueAt ?? defaultDue.toISOString(),
        assignment: shared
          ? { kind: 'household' }
          : { kind: 'member', memberId },
      })
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key })
      toast.success('Tarefa adicionada.')
    },
    onError: () =>
      toast.error('Não foi possível adicionar a tarefa. Tente novamente.'),
  })
  const tasks = query.data ?? []
  const mine = tasks.filter(
    ({ assignment }) =>
      assignment.kind === 'member' && assignment.memberId === memberId,
  )
  const houseTasks = tasks.filter(
    ({ assignment }) => assignment.kind === 'household',
  )
  const done = tasks.filter((task) => task.completedAt).length
  return { query, tasks, mine, houseTasks, done, complete, add, demo, house }
}
