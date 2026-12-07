import type { HouseDirectory } from '../members/member-access-schema.js'
import { HOUSE } from '../../config/house.js'
import type { BlockingPeriods, Occurrence } from './planning-schema.js'
import type { ScaleDistribution } from './planning-schema.js'

const dayMs = 86_400_000
const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
const timestamp = (date: string) => Date.parse(date + 'T00:00:00Z')
export function shiftDay(date: string, days: number) {
  return new Date(timestamp(date) + days * dayMs).toISOString().slice(0, 10)
}
export function monday(date: string) {
  return shiftDay(date, -((new Date(timestamp(date)).getUTCDay() + 6) % 7))
}
export function currentHouseDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: HOUSE.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  return ['year', 'month', 'day']
    .map((part) => parts.find((item) => item.type === part)?.value)
    .join('-')
}
export function scheduledOn(
  routine: HouseDirectory['routines'][number],
  date: string,
) {
  if (date < routine.start) return false
  const weekday = dayNames[new Date(timestamp(date)).getUTCDay()]
  switch (routine.frequency) {
    case 'once':
      return date === routine.start
    case 'daily':
      return !routine.days.length || routine.days.includes(weekday)
    case 'weekly':
      return routine.days.includes(weekday)
    case 'fortnightly':
      return (
        routine.days.includes(weekday) &&
        ((timestamp(monday(date)) - timestamp(monday(routine.start))) /
          (dayMs * 7)) %
          2 ===
          0
      )
    case 'monthly': {
      const [year, month] = date.split('-').map(Number)
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
      return (
        Number(date.slice(8)) === Math.min(Number(routine.start.slice(8)), last)
      )
    }
  }
}
export function isAvailable(
  blocks: BlockingPeriods,
  date: string,
  time: string,
) {
  if (!time) return true
  const covers = (day: string, period: BlockingPeriods[number]) =>
    (!period.from || period.from <= day) &&
    (!period.to || period.to >= day) &&
    period.days.includes(dayNames[new Date(timestamp(day)).getUTCDay()])
  return !blocks.some((period) =>
    period.start < period.end
      ? covers(date, period) && time >= period.start && time < period.end
      : (covers(date, period) && time >= period.start) ||
        (covers(shiftDay(date, -1), period) && time < period.end),
  )
}
function tieBreak(value: string) {
  return (
    Array.from(value).reduce(
      (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619),
      2166136261,
    ) >>> 0
  )
}
function rotationTurn(
  routine: HouseDirectory['routines'][number],
  date: string,
) {
  if (routine.frequency === 'monthly') {
    const [year, month] = date.split('-').map(Number)
    const [startYear, startMonth] = routine.start.split('-').map(Number)
    return (year - startYear) * 12 + month - startMonth
  }
  const elapsed = (timestamp(date) - timestamp(routine.start)) / dayMs
  const cycle = routine.frequency === 'fortnightly' ? 14 : 7
  let turn = 0
  for (let index = 0; index < cycle; index++) {
    if (scheduledOn(routine, shiftDay(routine.start, index)))
      turn += Math.floor(elapsed / cycle) + (index < elapsed % cycle ? 1 : 0)
  }
  return turn
}
export function planWeek(
  directory: HouseDirectory,
  week: string,
  availability: Map<string, BlockingPeriods>,
  existing: Occurrence[],
  distribution?: ScaleDistribution,
  window?: { from: string; through: string },
) {
  const assignable = new Set(
    directory.members.filter(isAssignableResident).map((member) => member.id),
  )
  const loads = new Map<string, number>()
  for (const task of existing) {
    const ids = task.assignee
      ? [task.assignee]
      : task.groupId
        ? task.eligibility
        : []
    for (const id of ids)
      loads.set(id, (loads.get(id) ?? 0) + task.weight / ids.length)
  }
  const result: Occurrence[] = []
  const existingIds = new Set(existing.map((task) => task.id))
  const routines = [...directory.routines].sort((a, b) =>
    a.id.localeCompare(b.id),
  )
  for (let offset = 0; offset < 7; offset++) {
    const date = shiftDay(week, offset)
    if (window && (date < window.from || date > window.through)) continue
    for (const routine of routines) {
      if (!scheduledOn(routine, date)) continue
      const id = routine.id + '-' + date
      if (existingIds.has(id)) continue
      const service = directory.services.find(
        (value) => value.id === routine.serviceId,
      )
      const area = directory.areas.find(
        (value) => value.id === (routine.areaId ?? service?.areaId),
      )
      if (!service || !area) continue
      const pool = area.responsibleIds.filter((id) => assignable.has(id)).sort()
      let eligibility = pool
      let assignee = ''
      let groupId = ''
      const strategy = distribution ?? routine.strategy
      if (strategy === 'fixed') {
        eligibility = pool.filter((id) => id === routine.assignee)
        assignee = eligibility[0] ?? ''
      } else if (strategy === 'family') {
        const group = directory.groups.find(
          (item) => item.id === routine.groupId,
        )
        eligibility = pool.filter((id) => group?.members.includes(id))
        if (eligibility.length) groupId = routine.groupId
      } else if (strategy === 'balanced' || strategy === 'rotation') {
        eligibility = pool.filter(
          (id) =>
            (distribution || routine.participants.includes(id)) &&
            (routine.timeMode !== 'fixed' ||
              isAvailable(availability.get(id) ?? [], date, routine.time)),
        )
        if (strategy === 'balanced') {
          assignee =
            [...eligibility].sort(
              (a, b) =>
                (loads.get(a) ?? 0) - (loads.get(b) ?? 0) ||
                tieBreak(id + a) - tieBreak(id + b),
            )[0] ?? ''
        } else if (eligibility.length) {
          const roster = distribution
            ? pool
            : routine.participants.filter((id) => pool.includes(id))
          const turn = rotationTurn(routine, date) % roster.length
          assignee =
            [...roster.slice(turn), ...roster.slice(0, turn)].find((id) =>
              eligibility.includes(id),
            ) ?? ''
        }
      }
      const weight = Number(service.weight)
      const responsible = assignee ? [assignee] : groupId ? eligibility : []
      for (const memberId of responsible)
        loads.set(
          memberId,
          (loads.get(memberId) ?? 0) + weight / responsible.length,
        )
      result.push({
        id,
        routineId: routine.id,
        serviceId: service.id,
        areaId: area.id,
        name: routine.name,
        date,
        weight,
        timeMode: routine.timeMode,
        time: routine.time,
        assignee,
        groupId,
        eligibility,
        volunteer: strategy === 'volunteer',
        done: false,
      })
    }
  }
  return result
}

export function isAssignableResident(
  member: HouseDirectory['members'][number],
) {
  return member.status === 'active' || member.status === 'pending'
}
