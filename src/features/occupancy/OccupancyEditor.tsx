import { SetupEditor, field } from '@/components/common/SetupEditor'
import { assignmentInfo } from '@/features/households/household-schema'
import {
  assignOccupancy,
  currentMember,
  requestOccupancy,
} from '@/features/households/household-service'
import type { HouseActions } from '@/features/households/HouseGate'
import type { HouseholdArea } from '@/features/areas/area-schema'

export function OccupancyEditor({
  house,
  update,
  area,
  request = false,
}: HouseActions & { area: HouseholdArea; request?: boolean }) {
  const kind = area.occupancy
  if (kind === 'none') return null
  const member = currentMember(house)
  const targets =
    kind === 'family'
      ? house.families.filter(
          (f) => !f.archived && (!request || f.id === member.familyId),
        )
      : house.members.filter(
          (m) =>
            m.status === 'active' &&
            (!request || kind === 'group' || m.id === member.id),
        )
  if (!targets.length)
    return (
      <p className="muted text-sm">
        {kind === 'family'
          ? 'Vincule um núcleo ativo antes de continuar.'
          : 'Cadastre um ocupante ativo.'}
      </p>
    )
  const choices = targets.map(({ id, name }) => ({ value: id, label: name }))
  return (
    <SetupEditor
      title={request ? 'Solicitar ocupação' : 'Atribuir ocupação'}
      schema={assignmentInfo}
      defaults={{
        kind,
        targets: request && kind === 'group' ? [member.id] : [],
        start: '',
        end: '',
        note: '',
      }}
      fields={[
        field(
          'targets',
          kind === 'family' ? 'Núcleo familiar' : 'Ocupantes',
          'multi',
          choices,
        ),
        field('start', 'Início previsto', 'date'),
        field('end', 'Término previsto', 'date'),
        field('note', 'Observação opcional', 'textarea'),
      ]}
      onSave={(data) =>
        update((next) => {
          if (request) requestOccupancy(next, area.id, data)
          else assignOccupancy(next, area.id, data)
        })
      }
    />
  )
}
