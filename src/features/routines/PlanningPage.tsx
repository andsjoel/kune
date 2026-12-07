import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Wrench, Pencil, Plus } from 'lucide-react'
import { Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import {
  SetupEditor,
  field,
  options,
  type Field,
} from '@/components/common/SetupEditor'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import {
  frequencies,
  timeModes,
  routineDraft,
  serviceDraft,
  taskCreationDraft,
} from './planning-schema'
import { currentHouseDate } from './use-scale'
import { isAssignableResident } from './scale'

const pageSize = 25
const dayOptions = options({
  mon: 'SEG',
  tue: 'TER',
  wed: 'QUA',
  thu: 'QUI',
  fri: 'SEX',
  sat: 'SÁB',
  sun: 'DOM',
})
const choose = { value: '', label: 'Selecione' }

export function PlanningPage() {
  const { catalog } = useParams()
  const { user, query, mutate } = useHouseDirectory()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const servicesPage = catalog === 'services'

  if (
    !servicesPage &&
    catalog !== 'planning' &&
    catalog !== 'tasks' &&
    catalog !== 'routines'
  )
    return <Navigate to="/tasks" replace />
  if (user && query.isPending) return <LoadingState />
  if (user && query.isError) return <ErrorState onRetry={query.refetch} />
  const {
    areas = [],
    services = [],
    routines = [],
    members = [],
    admin = false,
  } = query.data ?? {}
  const serviceFields: Field[] = [
    field('name', 'Nome do serviço'),
    {
      ...field(
        'weight',
        'Peso',
        'radio',
        options({ '1': '1', '2': '2', '3': '3', '4': '4', '5': '5' }),
      ),
      appearance: 'cards',
      columns: 5,
    },
  ]
  const routineFields: Field[] = [
    {
      ...field('serviceId', 'Serviço', 'select', [
        choose,
        ...services.map(({ id, name }) => ({ value: id, label: name })),
      ]),
      searchable: true,
    },
    field('name', 'Nome da rotina'),
    field('areaId', 'Ambiente', 'select', [
      choose,
      ...areas.map(({ id, name }) => ({ value: id, label: name })),
    ]),
    {
      ...field('frequency', 'Frequência', 'select', options(frequencies)),
    },
    {
      ...field('days', 'Dias da semana', 'multi', dayOptions),
      appearance: 'cards',
      columns: 7,
      when: ({ frequency }) => frequency !== 'once' && frequency !== 'monthly',
    },
    { ...field('start', 'Início da rotina', 'date') },
    { ...field('timeMode', 'Horário', 'select', options(timeModes)) },
    {
      ...field('time', 'Hora e minutos', 'time'),
      when: ({ timeMode }) => timeMode !== 'flexible',
    },
  ]
  const visible = services
  const creationFields: Field[] = [
    {
      ...field(
        'kind',
        'Tipo',
        'radio',
        admin
          ? options({ single: 'Única', recurring: 'Recorrente' })
          : options({ single: 'Única' }),
      ),
      appearance: 'segments',
      onSelect: (_kind, set) => set('strategy', 'volunteer'),
    },
    ...routineFields.map((item): Field => {
      if (['serviceId', 'name', 'areaId'].includes(item.name))
        return {
          ...item,
          step: 1,
          name: item.name,
          label: item.name === 'name' ? 'Nome' : item.label,
        }
      return {
        ...item,
        step: 2,
        choices:
          item.name === 'frequency'
            ? options(frequencies).filter((choice) => choice.value !== 'once')
            : item.choices,
        when: (values) =>
          values.kind === 'recurring' && (!item.when || item.when(values)),
      }
    }),
    {
      ...field('date', 'Data', 'date'),
      step: 2,
      when: ({ kind }) => kind === 'single',
    },
    {
      ...field('time', 'Horário (opcional)', 'time'),
      step: 2,
      when: ({ kind }) => kind === 'single',
    },
    {
      name: 'strategy',
      label: 'Responsável',
      type: 'select',
      step: 3,
      choices: ({ kind }) =>
        options(
          kind === 'single'
            ? {
                volunteer: 'Voluntário',
                fixed: 'Escolher pessoa',
                balanced: 'Sortear',
              }
            : {
                volunteer: 'Voluntário',
                fixed: 'Responsável fixo',
                rotation: 'Rodízio',
                balanced: 'Sorteio equilibrado',
              },
        ),
    },
    {
      name: 'assignee',
      label: 'Pessoa responsável',
      type: 'select',
      step: 3,
      when: ({ strategy }) => strategy === 'fixed',
      choices: ({ areaId }) => [choose, ...eligible(areaId)],
    },
    {
      name: 'participants',
      label: 'Participantes',
      type: 'multi',
      step: 3,
      appearance: 'cards',
      when: ({ kind, strategy }) =>
        kind === 'recurring' &&
        (strategy === 'rotation' || strategy === 'balanced'),
      choices: ({ areaId }) => eligible(areaId),
    },
  ]
  function eligible(areaId: unknown) {
    const area = areas.find((item) => item.id === areaId)
    return members
      .filter(
        (member) =>
          isAssignableResident(member) &&
          area?.responsibleIds.includes(member.id),
      )
      .map(({ id, name }) => ({ value: id, label: name }))
  }
  const create = (
    <SetupEditor
      title="Adicionar rotina"
      description=""
      fields={creationFields}
      steps={['Tipo', 'Serviço e ambiente', 'Frequência', 'Responsável']}
      schema={taskCreationDraft}
      defaults={{
        kind: 'single',
        serviceId: '',
        name: '',
        areaId: '',
        frequency: 'weekly',
        days: [],
        start: currentHouseDate(),
        date: currentHouseDate(),
        timeMode: 'flexible',
        time: '',
        strategy: 'volunteer',
        assignee: '',
        participants: [],
        groupId: '',
      }}
      trigger={
        <Button disabled={!admin}>
          <Plus size={18} />
          Adicionar rotina
        </Button>
      }
      onSave={async ({ kind, ...data }) => {
        await mutate({
          action: kind === 'single' ? 'add-occurrence' : 'save-routine',
          data,
        })
        await queryClient.invalidateQueries({ queryKey: ['scale'] })
      }}
    />
  )
  const pages = Math.max(1, Math.ceil(visible.length / pageSize))
  const currentPage = Math.min(page, pages - 1)
  const serviceEditor = (service?: (typeof services)[number]) => (
    <SetupEditor
      title={service ? 'Editar serviço' : 'Adicionar serviço'}
      description=""
      fields={serviceFields}
      schema={serviceDraft}
      defaults={service ?? { name: '', weight: '1' }}
      trigger={
        service ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={'Editar ' + service.name}
          >
            <Pencil size={18} />
          </Button>
        ) : (
          <Button>
            <Plus size={18} />
            Adicionar serviço
          </Button>
        )
      }
      onSave={(data) =>
        mutate({ action: 'save-service', data: { ...data, id: service?.id } })
      }
    />
  )
  const routineEditor = (routine?: (typeof routines)[number]) => (
    <SetupEditor
      title={routine ? 'Editar rotina' : 'Adicionar rotina'}
      description=""
      fields={
        routine?.frequency === 'once'
          ? routineFields
          : routineFields.map((item) =>
              item.name === 'frequency'
                ? {
                    ...item,
                    choices: options(frequencies).filter(
                      (choice) => choice.value !== 'once',
                    ),
                  }
                : item,
            )
      }
      schema={routineDraft}
      defaults={{
        ...(routine ?? {
          name: '',
          serviceId: '',
          frequency: 'weekly',
          days: [],
          start: '',
          timeMode: 'flexible',
          time: '',
        }),
        areaId:
          routine?.areaId ??
          services.find((service) => service.id === routine?.serviceId)
            ?.areaId ??
          '',
      }}
      trigger={
        routine ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={'Editar ' + routine.name}
          >
            <Pencil size={18} />
          </Button>
        ) : (
          <Button>
            <Plus size={18} />
            Adicionar rotina
          </Button>
        )
      }
      onSave={(data) =>
        mutate({ action: 'save-routine', data: { ...data, id: routine?.id } })
      }
    />
  )

  return (
    <>
      <PageHeader
        title={servicesPage ? 'Serviços' : 'Rotinas'}
        backTo="/tasks"
      />
      <div className="profile-links">
        {servicesPage ? (
          <>
            {admin && serviceEditor()}
            {!visible.length && (
              <EmptyState
                title="Nenhum serviço cadastrado"
                description={
                  admin
                    ? 'Adicione um serviço para reutilizá-lo nas rotinas.'
                    : undefined
                }
              />
            )}
            {visible
              .slice(currentPage * pageSize, (currentPage + 1) * pageSize)
              .map((service) => {
                return (
                  <article className="card resident-group-row" key={service.id}>
                    <span className="module-icon" data-tone="green">
                      <Wrench size={20} aria-hidden="true" />
                    </span>
                    <div className="resident-label">
                      <strong>{service.name}</strong>
                      <small className="muted">Peso {service.weight}</small>
                    </div>
                    {admin && serviceEditor(service)}
                  </article>
                )
              })}
            {pages > 1 && (
              <nav
                className="flex items-center justify-between gap-2"
                aria-label="Paginação de serviços"
              >
                <Button
                  variant="outline"
                  disabled={currentPage === 0}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Anterior
                </Button>
                <span aria-live="polite">
                  {currentPage + 1} / {pages}
                </span>
                <Button
                  variant="outline"
                  disabled={currentPage === pages - 1}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Próxima
                </Button>
              </nav>
            )}
          </>
        ) : (
          <>
            {user && !!services.length && !!areas.length && create}
            {user &&
              !!routines.length &&
              (!services.length || !areas.length) && (
                <p className="muted">
                  Cadastre um serviço e um ambiente para adicionar rotinas.
                </p>
              )}
            {!routines.length && (
              <EmptyState
                title="Nenhuma rotina cadastrada"
                description={
                  user
                    ? services.length && areas.length
                      ? 'Adicione uma rotina para programar as tarefas da casa.'
                      : 'Cadastre um serviço e um ambiente para adicionar rotinas.'
                    : undefined
                }
              />
            )}
            {routines.map((routine) => (
              <article className="card resident-group-row" key={routine.id}>
                <span className="module-icon" data-tone="purple">
                  <CalendarClock size={20} aria-hidden="true" />
                </span>
                <div className="resident-label">
                  <strong>{routine.name}</strong>
                  <small className="muted">
                    {services.find(({ id }) => id === routine.serviceId)?.name}{' '}
                    · {frequencies[routine.frequency]}
                  </small>
                  {routine.areaId && (
                    <small className="muted">
                      {areas.find(({ id }) => id === routine.areaId)?.name}
                    </small>
                  )}
                  <small className="muted">
                    {routine.start.split('-').reverse().join('/')} ·{' '}
                    {timeModes[routine.timeMode]} {routine.time}
                  </small>
                </div>
                {admin && routineEditor(routine)}
              </article>
            ))}
          </>
        )}
      </div>
    </>
  )
}
