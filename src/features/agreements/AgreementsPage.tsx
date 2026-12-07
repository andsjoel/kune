import { Link, useParams } from 'react-router'
import { HeartHandshake } from 'lucide-react'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { SectionHeader } from '@/components/common/PageHeader'
import { HouseGate, type HouseActions } from '@/features/households/HouseGate'
import {
  agreementInfo,
  type HouseholdAgreement,
} from '@/features/households/household-schema'
import {
  newId,
  put,
  requireAdmin,
  validateTargets,
} from '@/features/households/household-service'

const categories = {
  care: 'Cuidados com a casa',
  visits: 'Visitas',
  noise: 'Silêncio e horários',
  resources: 'Uso de recursos',
  other: 'Outros',
}
const scopes = {
  house: 'Geral da casa',
  area: 'De ambiente',
  resource: 'De recurso',
}
const statuses = {
  draft: 'Rascunho',
  proposed: 'Proposto',
  active: 'Ativo',
  archived: 'Arquivado',
}
function AgreementEditor({
  house,
  update,
  agreement,
}: HouseActions & { agreement?: HouseholdAgreement }) {
  return (
    <SetupEditor
      title={agreement ? 'Editar combinado' : 'Criar combinado'}
      schema={agreementInfo}
      fields={[
        field('title', 'Título'),
        field('description', 'Descrição', 'textarea'),
        field('category', 'Categoria', 'select', options(categories)),
        field('scope', 'Escopo', 'select', options(scopes)),
        {
          ...field(
            'areas',
            'Ambientes',
            'multi',
            house.areas
              .filter((a) => !a.archived || agreement?.areas.includes(a.id))
              .map(({ id, name }) => ({ value: id, label: name })),
          ),
          when: (v) => v.scope === 'area',
        },
        {
          ...field(
            'resources',
            'Recursos',
            'multi',
            house.resources.map(({ id, name }) => ({ value: id, label: name })),
          ),
          when: (v) => v.scope === 'resource',
        },
        field('status', 'Status', 'select', options(statuses)),
      ]}
      defaults={
        agreement
          ? agreementInfo.parse(agreement)
          : {
              title: '',
              description: '',
              category: 'care',
              scope: 'house',
              areas: [],
              resources: [],
              status: 'draft',
            }
      }
      onSave={(data) =>
        update((next) => {
          const actor = requireAdmin(next)
          const areas = data.scope === 'area' ? data.areas : []
          const resources = data.scope === 'resource' ? data.resources : []
          if (data.scope === 'area' && !areas.length)
            throw new Error('Selecione ao menos um ambiente.')
          if (data.scope === 'resource' && !resources.length)
            throw new Error('Selecione ao menos um recurso.')
          validateTargets(next, areas, 'areas')
          validateTargets(next, resources, 'resources')
          const previous = next.agreements.find((a) => a.id === agreement?.id)
          const now = new Date().toISOString()
          put(next.agreements, {
            ...data,
            areas,
            resources,
            id: agreement?.id ?? newId(),
            householdId: next.id,
            createdAt: previous?.createdAt ?? now,
            updatedAt: now,
            authorId: previous?.authorId ?? actor.id,
          })
        })
      }
    />
  )
}
export function AgreementsPage() {
  const { agreementId } = useParams()
  return (
    <HouseGate
      title="Combinados"
      description="Registre os acordos que orientam o dia a dia da comunidade."
    >
      {(props) => {
        const selected = props.house.agreements.find(
          ({ id }) => id === agreementId,
        )
        if (agreementId && !selected)
          return <p role="status">Combinado não encontrado.</p>
        const agreements = selected ? [selected] : props.house.agreements
        return (
          <>
            {selected ? (
              <Link className="text-link" to="/house/agreements">
                Todos os combinados
              </Link>
            ) : (
              <AgreementEditor {...props} />
            )}
            {!agreements.length && (
              <p className="muted mt-4">Nenhum combinado registrado ainda.</p>
            )}
            <div className="module-grid mt-4">
              {agreements.map((a) => (
                <section className="card" key={a.id}>
                  <SectionHeader
                    title={a.title}
                    icon={HeartHandshake}
                    tone="coral"
                  />
                  <p className="muted mb-2">
                    {statuses[a.status]} · {categories[a.category]} ·{' '}
                    {scopes[a.scope]}
                  </p>
                  <p className="mb-2 whitespace-pre-wrap wrap-anywhere">
                    {a.description}
                  </p>
                  <ul className="setup-links">
                    {a.areas.map((id) => (
                      <li key={id}>
                        <Link className="text-link" to={'/house/areas/' + id}>
                          {
                            props.house.areas.find((area) => area.id === id)
                              ?.name
                          }
                        </Link>
                      </li>
                    ))}
                    {a.resources.map((id) => (
                      <li key={id}>
                        <Link
                          className="text-link"
                          to={'/house/resources/' + id}
                        >
                          {
                            props.house.resources.find(
                              (resource) => resource.id === id,
                            )?.name
                          }
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {selected ? (
                    <>
                      <p className="muted text-xs mb-3">
                        {
                          props.house.members.find(
                            ({ id }) => id === a.authorId,
                          )?.name
                        }{' '}
                        · Atualizado em{' '}
                        {new Date(a.updatedAt).toLocaleDateString('pt-BR')}
                      </p>
                      <AgreementEditor {...props} agreement={a} />
                    </>
                  ) : (
                    <Link
                      className="text-link"
                      to={'/house/agreements/' + a.id}
                    >
                      Ver e editar {a.title}
                    </Link>
                  )}
                </section>
              ))}
            </div>
          </>
        )
      }}
    </HouseGate>
  )
}
