import type { Task } from '@/types/domain'
import { taskSchema } from './task-schema'
import type { TaskRepository } from './task-repository'

export function workspaceTaskRepository(scope: string): TaskRepository {
  const storageKey = (houseId: string) =>
    ['kune', 'tasks', 'v1', scope, houseId].join(':')
  const read = (key: string) =>
    taskSchema.parse(JSON.parse(localStorage.getItem(key) ?? '[]'))
  async function change(houseId: string, apply: (tasks: Task[]) => Task[]) {
    const key = storageKey(houseId)
    const commit = () =>
      localStorage.setItem(
        key,
        JSON.stringify(taskSchema.parse(apply(read(key)))),
      )
    if (navigator.locks) await navigator.locks.request(key, commit)
    else commit()
  }
  return {
    async list(houseId) {
      return read(storageKey(houseId))
        .filter((task) => task.householdId === houseId)
        .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    },
    async add(houseId, _day, task) {
      await change(houseId, (tasks) => [
        ...tasks,
        { ...task, householdId: houseId },
      ])
    },
    async complete(houseId, _day, id) {
      await change(houseId, (tasks) =>
        tasks.map((task) =>
          task.id === id && !task.completedAt
            ? { ...task, completedAt: new Date().toISOString() }
            : task,
        ),
      )
    },
  }
}
