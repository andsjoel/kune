import { createHash, randomUUID } from 'node:crypto'
import type { DocumentSnapshot, Firestore } from '@google-cloud/firestore'
import { HOUSE } from '../src/config/house.ts'
import { houseDirectory } from '../src/features/members/member-access-schema.ts'
import {
  blockingPeriods,
  weekRecord,
  type adHocDraft,
  type BlockingPeriods,
} from '../src/features/routines/planning-schema.ts'
import {
  currentHouseDate,
  monday,
  planWeek,
  shiftDay,
} from '../src/features/routines/scale.ts'
import type { ScaleDistribution } from '../src/features/routines/planning-schema.ts'
import type { z } from 'zod'
import { AccessError } from './access-error.ts'

export function scaleService(
  db: Firestore,
  loadDirectory: () => Promise<unknown>,
) {
  const house = db.collection('houses').doc(HOUSE.id)
  const weeks = house.collection('weeks')
  const availability = house.collection('availability')
  const read = (snapshot: DocumentSnapshot) =>
    weekRecord.parse(snapshot.data() ?? {})
  async function context() {
    const [directory, blocks] = await Promise.all([
      loadDirectory(),
      availability.get(),
    ])
    return {
      directory: houseDirectory.parse(directory),
      periods: new Map(
        blocks.docs.map((doc) => [
          doc.id,
          blockingPeriods.parse(doc.data().periods),
        ]),
      ),
    }
  }
  function weekRef(start: string) {
    if (monday(start) !== start)
      throw new AccessError(400, 'Selecione uma segunda-feira para a escala.')
    return weeks.doc(start)
  }
  async function fillUpcoming() {
    const from = currentHouseDate()
    const through = shiftDay(from, 6)
    const input = await context()
    if (!input.directory.routines.length) return
    const starts = [...new Set([monday(from), monday(through)])]
    await Promise.all(
      starts.map((start) =>
        db.runTransaction(async (tx) => {
          const ref = weekRef(start)
          const saved = read(await tx.get(ref))
          const next = planWeek(
            input.directory,
            start,
            input.periods,
            saved.tasks,
            undefined,
            { from, through },
          )
          if (next.length)
            tx.set(ref, { ...saved, tasks: [...saved.tasks, ...next] })
        }),
      ),
    )
  }
  async function preview(start: string, distribution?: ScaleDistribution) {
    const [inputs, snapshot] = await Promise.all([
      context(),
      weekRef(start).get(),
    ])
    const saved = read(snapshot)
    const tasks = saved.confirmed
      ? saved.tasks
      : [
          ...saved.tasks,
          ...planWeek(
            inputs.directory,
            start,
            inputs.periods,
            saved.tasks,
            distribution,
          ),
        ]
    return { ...saved, tasks, signature: signature(tasks) }
  }
  function signature(tasks: unknown) {
    return createHash('sha256').update(JSON.stringify(tasks)).digest('hex')
  }
  async function confirm(
    start: string,
    expected: string,
    distribution?: ScaleDistribution,
  ) {
    const inputs = await context()
    const ref = weekRef(start)
    return db.runTransaction(async (tx) => {
      const saved = read(await tx.get(ref))
      if (saved.confirmed) return saved
      const tasks = [
        ...saved.tasks,
        ...planWeek(
          inputs.directory,
          start,
          inputs.periods,
          saved.tasks,
          distribution,
        ),
      ]
      if (signature(tasks) !== expected)
        throw new AccessError(409, 'A escala mudou. Gere a prévia novamente.')
      if (!tasks.some((task) => task.routineId))
        throw new AccessError(
          409,
          'Nenhuma rotina programada para esta semana.',
        )
      if (
        tasks.some((task) => !task.assignee && !task.groupId && !task.volunteer)
      )
        throw new AccessError(
          409,
          'Revise as rotinas com tarefas sem responsável elegível.',
        )
      const result = { confirmed: true, tasks }
      tx.set(ref, result)
      return result
    })
  }
  async function addAdHoc(data: z.infer<typeof adHocDraft>) {
    const { directory, periods } = await context()
    const service = directory.services.find(
      (item) => item.id === data.serviceId,
    )
    const area = directory.areas.find((item) => item.id === data.areaId)
    if (!service) throw new AccessError(400, 'Selecione um serviço cadastrado.')
    if (!area) throw new AccessError(400, 'Selecione um ambiente cadastrado.')
    const ref = weekRef(monday(data.date))
    const id = randomUUID()
    await db.runTransaction(async (tx) => {
      const saved = read(await tx.get(ref))
      const [generated] = planWeek(
        {
          ...directory,
          routines: [
            {
              id,
              name: data.name ?? service.name,
              serviceId: service.id,
              areaId: area.id,
              start: data.date,
              frequency: 'once',
              days: [],
              timeMode: data.time ? 'fixed' : 'flexible',
              time: data.time,
              strategy: data.strategy,
              assignee: data.assignee,
              groupId: '',
              participants: area.responsibleIds,
            },
          ],
        },
        monday(data.date),
        periods,
        saved.tasks,
      )
      if (!generated || (!generated.assignee && !generated.volunteer))
        throw new AccessError(
          400,
          'Nenhum responsável elegível para essa tarefa.',
        )
      const { routineId, ...task } = generated
      void routineId
      tx.set(ref, { ...saved, tasks: [...saved.tasks, { ...task, id }] })
    })
  }
  async function updateTask(
    start: string,
    id: string,
    uid: string,
    action: 'claim' | 'complete',
  ) {
    const ref = weekRef(start)
    await db.runTransaction(async (tx) => {
      const saved = read(await tx.get(ref))
      const task = saved.tasks.find((item) => item.id === id)
      if (!task) throw new AccessError(404, 'Tarefa não encontrada.')
      if (action === 'claim') {
        if (task.assignee === uid) return
        if (
          !task.volunteer ||
          task.assignee ||
          task.done ||
          !task.eligibility.includes(uid)
        )
          throw new AccessError(
            403,
            'Essa tarefa não está disponível para você.',
          )
        task.assignee = uid
      } else {
        if (
          task.assignee !== uid &&
          !(task.groupId && task.eligibility.includes(uid))
        )
          throw new AccessError(
            403,
            'Somente um responsável pode concluir a tarefa.',
          )
        task.done = true
      }
      tx.set(ref, saved)
    })
  }
  return {
    listOccurrences: async () => {
      await fillUpcoming()
      return {
        tasks: (await weeks.get()).docs.flatMap(
          (snapshot) => read(snapshot).tasks,
        ),
      }
    },
    readWeek: async (start: string) => {
      const ref = weekRef(start)
      if (start === monday(currentHouseDate())) await fillUpcoming()
      return read(await ref.get())
    },
    preview,
    confirm,
    addAdHoc,
    updateTask,
    async saveAvailability(uid: string, periods: BlockingPeriods) {
      await availability.doc(uid).set({ periods })
    },
  }
}
