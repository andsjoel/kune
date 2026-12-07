import type { ReactElement } from 'react'
import { AddEntryDialog } from '@/components/common/AddEntryDialog'
import { areas } from '@/mocks/fixtures'
import { useTasks } from './use-tasks'

const options = areas.map(({ id, name }) => ({ value: id, label: name }))

export function AddTask({
  trigger,
  now,
}: {
  trigger: ReactElement
  now?: Date
}) {
  const { add } = useTasks(now)
  return (
    <AddEntryDialog
      trigger={trigger}
      title="Adicionar tarefa"
      description="Adicione uma tarefa para você, com prazo às 20h de hoje."
      categoryLabel="Ambiente"
      options={options}
      onAdd={({ title, category }) =>
        add.mutateAsync({ title, areaId: category })
      }
    />
  )
}
