import type { Task } from '@/types/domain'

export interface TaskRepository {
  list(householdId: string, day: string): Promise<Task[]>
  complete(householdId: string, day: string, id: string): Promise<void>
  add(householdId: string, day: string, task: Task): Promise<void>
}
