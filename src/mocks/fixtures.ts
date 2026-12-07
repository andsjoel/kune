import { addDays, set } from 'date-fns'
import type {
  Announcement,
  Expense,
  FamilyUnit,
  Household,
  HouseholdArea,
  HouseholdEvent,
  HouseholdMember,
  ShoppingItem,
  ShoppingList,
  Task,
  User,
} from '@/types/domain'

export const household: Household = {
  id: 'casa-jatoba',
  name: 'Nossa casa',
  location: 'Maceió, AL',
}
export const user: User = { id: 'user-demo', name: 'Marina Lima' }
export const currentMemberId = 'marina'
const householdId = household.id

export const families: FamilyUnit[] = ['Lima', 'Costa', 'Souza', 'Ramos'].map(
  (name, index) => ({
    id: String(index + 1),
    householdId,
    name,
  }),
)
export const members: HouseholdMember[] = [
  {
    id: currentMemberId,
    userId: user.id,
    familyUnitId: '1',
    name: user.name,
    role: 'admin',
  },
  { id: 'lia', familyUnitId: '1', name: 'Lia Lima', role: 'dependent' },
  { id: 'rafa', familyUnitId: '2', name: 'Rafael Costa', role: 'resident' },
  { id: 'bia', familyUnitId: '3', name: 'Beatriz Souza', role: 'resident' },
  { id: 'leo', familyUnitId: '4', name: 'Leonardo Ramos', role: 'resident' },
  { id: 'nina', familyUnitId: '4', name: 'Nina Ramos', role: 'dependent' },
].map((member): HouseholdMember => ({
  ...member,
  role: member.role as HouseholdMember['role'],
  householdId,
  status: 'active',
}))

export const areas: HouseholdArea[] = [
  { id: 'kitchen', name: 'Cozinha' },
  { id: 'outdoors', name: 'Área externa' },
  { id: 'common', name: 'Áreas comuns' },
  { id: 'laundry', name: 'Lavanderia' },
].map((area) => ({ ...area, householdId }))

function onDay(now: Date, days: number, hours: number) {
  return set(addDays(now, days), {
    hours,
    minutes: 0,
    seconds: 0,
    milliseconds: 0,
  }).toISOString()
}

export function tasksForDay(now: Date): Task[] {
  const rows = [
    ['trash', 'Retirar o lixo', 'outdoors', 'marina', 18, false],
    ['kitchen', 'Limpar a cozinha', 'kitchen', 'marina', 19, false],
    ['garden', 'Organizar a área externa', 'outdoors', 'marina', 20, false],
    ['plants', 'Regar as plantas', 'outdoors', 'rafa', 8, true],
    ['laundry', 'Estender as toalhas', 'laundry', 'bia', 9, true],
    ['living', 'Arrumar a sala', 'common', 'leo', 10, true],
    ['table', 'Limpar a mesa', 'common', 'bia', 11, true],
    ['pantry', 'Revisar a despensa', 'kitchen', 'rafa', 17, false],
  ] as const
  return rows.map(([id, title, areaId, memberId, hour, done]) => ({
    id,
    householdId,
    title,
    areaId,
    assignment: { kind: 'member', memberId },
    dueAt: onDay(now, 0, hour),
    completedAt: done ? onDay(now, 0, hour) : undefined,
  }))
}

export const shoppingList: ShoppingList = {
  id: 'shared',
  householdId,
  name: 'Lista compartilhada',
}
export const shoppingItems: ShoppingItem[] = [
  {
    id: 'milk',
    title: 'Leite integral',
    category: 'Mercado',
    amount: '2 L',
    priority: true,
    purchased: false,
  },
  {
    id: 'soap',
    title: 'Detergente',
    category: 'Limpeza',
    amount: '1 un.',
    priority: true,
    purchased: false,
  },
  {
    id: 'fruit',
    title: 'Banana',
    category: 'Hortifruti',
    amount: '1 kg',
    priority: false,
    purchased: false,
  },
  {
    id: 'rice',
    title: 'Arroz',
    category: 'Mercado',
    amount: '2 kg',
    priority: false,
    purchased: true,
  },
].map((item) => ({ ...item, householdId, listId: shoppingList.id }))

export function expensesForMonth(now: Date): Expense[] {
  // Keep this monthly fixture within the reference month, including on its final day.
  const due = (day: number) =>
    new Date(now.getFullYear(), now.getMonth(), day, 12).toISOString()
  return [
    {
      id: 'rent',
      title: 'Aluguel da casa',
      cents: 280000,
      dueAt: due(5),
      paid: true,
      split: 'families',
      householdId,
    },
    {
      id: 'internet',
      title: 'Internet',
      cents: 12990,
      dueAt: due(15),
      paid: false,
      split: 'members',
      householdId,
    },
    {
      id: 'energy',
      title: 'Energia elétrica',
      cents: 24680,
      dueAt: due(22),
      paid: false,
      split: 'families',
      householdId,
    },
  ]
}

export function upcomingEvents(now: Date): HouseholdEvent[] {
  return [
    {
      id: 'lunch',
      title: 'Almoço coletivo',
      startsAt: onDay(now, 2, 12),
      location: 'Varanda',
    },
    {
      id: 'cleaning',
      title: 'Faxina geral',
      startsAt: onDay(now, 4, 9),
      location: household.name,
    },
    {
      id: 'meeting',
      title: 'Reunião da casa',
      startsAt: onDay(now, 7, 19),
      location: 'Sala',
    },
    {
      id: 'beach',
      title: 'Passeio à praia',
      startsAt: onDay(now, 10, 10),
      location: 'Pajuçara',
    },
  ].map((event) => ({ ...event, householdId }))
}
export const announcements: Announcement[] = [
  {
    id: 'plants',
    householdId,
    title: 'Temperos novos na varanda',
    body: 'O manjericão e a hortelã são para todo mundo. Podem usar!',
    authorId: 'bia',
  },
  {
    id: 'recycling',
    householdId,
    title: 'Dia da coleta seletiva',
    body: 'Vamos deixar os recicláveis separados na quinta à noite.',
    authorId: 'rafa',
  },
]
export const agreements = [
  'Avisar a casa quando for receber visitas.',
  'Deixar os espaços compartilhados prontos para a próxima pessoa.',
  'Planejar juntos as compras coletivas.',
]
