import { Link, useParams } from 'react-router'
import { z } from 'zod'
import { UsersRound } from 'lucide-react'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { SectionHeader } from '@/components/common/PageHeader'
import { HouseGate, type HouseActions } from '@/features/households/HouseGate'
import {
  familyInfo,
  type FamilyUnit,
} from '@/features/households/household-schema'
import {
  newId,
  put,
  requireAdmin,
  validateTargets,
} from '@/features/households/household-service'
import { memberOptions } from '@/features/members/MembersPage'
import { useAuth } from '@/features/auth/auth-context'
import { DirectoryGroups } from './DirectoryGroups'

const editorSchema = familyInfo.extend({ members: z.array(z.string()) })
function FamilyEditor({
  house,
  update,
  family,
}: { family?: FamilyUnit } & HouseActions) {
  const people = memberOptions(house)
  return (
    <SetupEditor
      title={family ? 'Editar núcleo' : 'Criar núcleo'}
      schema={editorSchema}
      fields={[
        field('name', 'Nome do núcleo'),
        field(
          'tone',
          'Cor',
          'select',
          options({
            green: 'Verde',
            blue: 'Azul',
            purple: 'Lilás',
            coral: 'Coral',
            yellow: 'Amarelo',
          }),
        ),
        field('avatar', 'URL do avatar', 'url'),
        field('description', 'Descrição', 'textarea'),
        field('members', 'Integrantes', 'multi', people),
        field('leaders', 'Responsáveis pelo núcleo', 'multi', people),
        field('archived', 'Arquivar núcleo', 'check'),
      ]}
      description="Selecionar um integrante de outro núcleo transfere seu vínculo."
      defaults={{
        ...(family
          ? familyInfo.parse(family)
          : {
              name: '',
              tone: 'green',
              avatar: '',
              description: '',
              leaders: [],
              archived: false,
            }),
        members: house.members
          .filter((m) => m.familyId === family?.id)
          .map(({ id }) => id),
      }}
      onSave={({ members, ...data }) =>
        update((next) => {
          requireAdmin(next)
          validateTargets(next, [...data.leaders, ...members], 'members')
          if (data.leaders.some((id) => !members.includes(id)))
            throw new Error('Responsáveis devem integrar o núcleo.')
          const id = family?.id ?? newId()
          if (
            data.archived &&
            next.occupancies.some(
              (item) =>
                item.kind === 'family' &&
                item.targets.includes(id) &&
                !item.endedAt,
            )
          )
            throw new Error(
              'Encerre as ocupações deste núcleo antes de arquivá-lo.',
            )
          for (const member of next.members) {
            if (!data.archived && members.includes(member.id)) {
              if (member.familyId !== id) {
                const previous = next.families.find(
                  (f) => f.id === member.familyId,
                )
                if (previous)
                  previous.leaders = previous.leaders.filter(
                    (leader) => leader !== member.id,
                  )
              }
              member.familyId = id
            } else if (member.familyId === id) member.familyId = ''
          }
          put(next.families, {
            ...data,
            leaders: data.archived ? [] : data.leaders,
            id,
            householdId: next.id,
          })
        })
      }
    />
  )
}
export function FamiliesPage() {
  const { user } = useAuth()
  return user ? <DirectoryGroups /> : <LocalFamiliesPage />
}

function LocalFamiliesPage() {
  const { familyId } = useParams()
  return (
    <HouseGate
      title="Núcleos familiares"
      description="Um núcleo pode reunir uma ou mais pessoas e ocupar vários ambientes."
    >
      {({ house, update }) => {
        const selected = house.families.find(({ id }) => id === familyId)
        if (familyId && !selected)
          return <p role="status">Núcleo não encontrado.</p>
        const families = selected ? [selected] : house.families
        return (
          <>
            {selected ? (
              <Link className="text-link" to="/house/families">
                Todos os núcleos
              </Link>
            ) : (
              <FamilyEditor house={house} update={update} />
            )}
            {families.length === 0 && (
              <p className="muted mt-4">
                Nenhum núcleo cadastrado. Você pode começar com uma única
                pessoa.
              </p>
            )}
            <div className="module-grid mt-4">
              {families.map((family) => {
                const members = house.members.filter(
                  (m) => m.familyId === family.id,
                )
                const areas = house.occupancies.filter(
                  (o) =>
                    !o.endedAt &&
                    o.kind === 'family' &&
                    o.targets.includes(family.id),
                )
                return (
                  <section className="card" key={family.id}>
                    <SectionHeader
                      title={family.name}
                      tone={family.tone}
                      icon={UsersRound}
                    />
                    {family.avatar && (
                      <img
                        className="avatar object-cover"
                        src={family.avatar}
                        alt=""
                      />
                    )}
                    <p className="muted mb-2">
                      {family.archived
                        ? 'Arquivado'
                        : members.length + ' integrantes'}
                    </p>
                    {family.description && <p>{family.description}</p>}
                    <ul className="divided-list">
                      {members.map((m) => (
                        <li key={m.id}>
                          {m.name}
                          {['child', 'dependent'].includes(m.kind) &&
                            ' · Dependente'}
                          {family.leaders.includes(m.id) && ' · Responsável'}
                        </li>
                      ))}
                    </ul>
                    <p className="muted my-2">
                      Ambientes:{' '}
                      {areas
                        .map(
                          (a) =>
                            house.areas.find(({ id }) => id === a.areaId)?.name,
                        )
                        .filter(Boolean)
                        .join(', ') || 'Nenhuma ocupação registrada'}
                    </p>
                    {selected ? (
                      <FamilyEditor
                        house={house}
                        update={update}
                        family={family}
                      />
                    ) : (
                      <Link
                        className="text-link"
                        to={'/house/families/' + family.id}
                      >
                        Ver e editar núcleo
                      </Link>
                    )}
                  </section>
                )
              })}
            </div>
          </>
        )
      }}
    </HouseGate>
  )
}
