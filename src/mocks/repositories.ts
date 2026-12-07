import { z } from 'zod'
import { parseISO } from 'date-fns'
import type { TaskRepository } from '@/features/routines/task-repository'
import type { ShoppingRepository } from '@/features/shopping/shopping-repository'
import { household, shoppingItems, tasksForDay } from './fixtures'

import { taskSchema } from '@/features/routines/task-schema'

const shoppingSchema = z.array(
  z.object({
    id: z.string(),
    householdId: z.string(),
    listId: z.string(),
    title: z.string(),
    category: z.string(),
    amount: z.string(),
    priority: z.boolean(),
    purchased: z.boolean(),
  }),
)

function read<T>(key: string, schema: z.ZodType<T>, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const result = schema.safeParse(JSON.parse(raw))
      if (result.success) return result.data
    }
  } catch {
    // The demo can display fixtures even when browser storage is unavailable.
  }
  return fallback()
}

function write(key: string, data: unknown) {
  localStorage.setItem(key, JSON.stringify(data))
}
const taskKey = (id: string, day: string) =>
  ['kune', 'v1', id, 'tasks', day].join(':')
const shoppingKey = (id: string) => ['kune', 'v1', id, 'shopping'].join(':')
const getTasks = (id: string, day: string) =>
  read(taskKey(id, day), taskSchema, () => tasksForDay(parseISO(day))).filter(
    (task) => task.householdId === id,
  )
const getItems = (id: string) =>
  read(shoppingKey(id), shoppingSchema, () => shoppingItems).filter(
    (item) => item.householdId === id,
  )

function assertDemoHouse(id: string) {
  if (id !== household.id) throw new Error('Casa indisponível na demonstração.')
}

export const taskRepository: TaskRepository = {
  async list(id, day) {
    return getTasks(id, day)
  },
  async complete(id, day, taskId) {
    assertDemoHouse(id)
    write(
      taskKey(id, day),
      getTasks(id, day).map((task) =>
        task.id === taskId && !task.completedAt
          ? { ...task, completedAt: new Date().toISOString() }
          : task,
      ),
    )
  },
  async add(id, day, task) {
    assertDemoHouse(id)
    write(taskKey(id, day), [
      ...getTasks(id, day),
      { ...task, householdId: id },
    ])
  },
}

export const shoppingRepository: ShoppingRepository = {
  async list(id) {
    return getItems(id)
  },
  async toggle(id, itemId) {
    assertDemoHouse(id)
    write(
      shoppingKey(id),
      getItems(id).map((item) =>
        item.id === itemId ? { ...item, purchased: !item.purchased } : item,
      ),
    )
  },
  async add(id, item) {
    assertDemoHouse(id)
    write(shoppingKey(id), [...getItems(id), { ...item, householdId: id }])
  },
}
