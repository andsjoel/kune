import { Plus } from 'lucide-react'
import { z } from 'zod'
import { format } from 'date-fns'
import { Button } from '@/components/ui/Button'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { requiredName } from '@/features/profile/profile-schema'
import { useTasks } from './use-tasks'

const schema = z.object({
  title: requiredName,
  scope: z.enum(['mine', 'house']),
  area: z.string(),
  date: z.iso.date({ error: 'Informe a data.' }),
  time: z.iso.time({ precision: -1, error: 'Informe a hora.' }),
})

export function AddWorkspaceTask() {
  const { add, house } = useTasks()
  const areas =
    house?.areas
      .filter((area) => !area.archived)
      .map((area) => ({ value: area.id, label: area.name })) ?? []
  return (
    <SetupEditor
      title="Adicionar tarefa"
      description="Defina a data, a hora e a quem a tarefa pertence."
      trigger={
        <Button>
          <Plus size={18} />
          Adicionar tarefa
        </Button>
      }
      schema={schema}
      defaults={{
        title: '',
        scope: 'mine',
        area: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        time: '20:00',
      }}
      fields={[
        field('title', 'Nome'),
        field(
          'scope',
          'Responsabilidade',
          'select',
          options({ mine: 'Individual', house: 'Casa' }),
        ),
        field('area', 'Ambiente', 'select', [
          { value: '', label: 'Sem ambiente' },
          ...areas,
        ]),
        field('date', 'Data', 'date'),
        field('time', 'Horário', 'time'),
      ]}
      onSave={({ title, scope, area, date, time }) =>
        add.mutateAsync({
          title,
          areaId: area,
          shared: scope === 'house',
          dueAt: new Date(date + 'T' + time).toISOString(),
        })
      }
    />
  )
}
