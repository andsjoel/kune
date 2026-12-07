export interface User {
  id: string
  name: string
}
export interface Household {
  id: string
  name: string
  location: string
}
interface HouseholdRecord {
  id: string
  householdId: string
}
export interface FamilyUnit extends HouseholdRecord {
  name: string
}
export interface HouseholdMember extends HouseholdRecord {
  userId?: string
  familyUnitId?: string
  name: string
  role: 'admin' | 'resident' | 'dependent'
  status: 'invited' | 'active' | 'inactive'
  permissions?: string[]
}
export interface HouseholdArea extends HouseholdRecord {
  name: string
}
export type Assignment =
  | { kind: 'member'; memberId: string }
  | { kind: 'family'; familyUnitId: string }
  | { kind: 'group'; memberIds: string[] }
  | { kind: 'household' }
export interface Routine extends HouseholdRecord {
  title: string
  areaId: string
  frequency: 'daily' | 'weekly' | 'monthly'
  assignment: Assignment
  allocation: 'fixed' | 'rotation'
  effort?: number
}
export interface Task extends HouseholdRecord {
  title: string
  areaId: string
  routineId?: string
  assignment: Assignment
  dueAt: string
  completedAt?: string
}
export interface MemberUnavailability extends HouseholdRecord {
  memberId: string
  startsAt: string
  endsAt: string
}
export interface TaskExchange extends HouseholdRecord {
  taskId: string
  requestedBy: string
  requestedFrom: string
  status: 'pending' | 'accepted' | 'declined'
}
export interface TaskExecution extends HouseholdRecord {
  taskId: string
  completedBy: string
  completedAt: string
}
export type ExpenseSplit =
  'members' | 'families' | 'amounts' | 'percentages' | 'individual'
export interface Expense extends HouseholdRecord {
  title: string
  cents: number
  dueAt: string
  paid: boolean
  split: ExpenseSplit
}
export interface ExpenseShare extends HouseholdRecord {
  expenseId: string
  recipient: Extract<Assignment, { kind: 'member' | 'family' }>
  cents: number
}
export interface ShoppingList extends HouseholdRecord {
  name: string
}
export interface ShoppingItem extends HouseholdRecord {
  listId: string
  title: string
  category: string
  priority: boolean
  purchased: boolean
  amount: string
}
export interface HouseholdEvent extends HouseholdRecord {
  title: string
  startsAt: string
  location: string
}
export interface Announcement extends HouseholdRecord {
  title: string
  body: string
  authorId: string
}
export interface MaintenanceRequest extends HouseholdRecord {
  title: string
  areaId: string
  status: 'open' | 'resolved'
}
