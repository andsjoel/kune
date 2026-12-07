import { Link, useParams } from 'react-router'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { SetupEditor, field, options } from '@/components/common/SetupEditor'
import { HouseGate, type HouseActions } from '@/features/households/HouseGate'
import {
  memberInfo,
  type HouseholdMember,
  type HouseholdSetup,
} from '@/features/households/household-schema'
import {
  newId,
  put,
  requireAdmin,
  validateTargets,
} from '@/features/households/household-service'
import { LOCAL_USER } from '@/features/onboarding/setup-repository'
import { useAuth } from '@/features/auth/auth-context'
import { DirectoryMembers } from './DirectoryMembers'

const kinds = {
  adult: 'Adulto',
  dependent: 'Dependente',
  child: 'Criança',
  other: 'Outro',
}
const roles = {
  owner: 'Proprietário da comunidade',
  admin: 'Administrador',
  resident: 'Morador',
  dependent: 'Dependente sem acesso',
}
const statuses = {
  active: 'Ativo',
  invited: 'Convite local',
  inactive: 'Inativo',
}

export function memberOptions(house: HouseholdSetup) {
  return house.members
    .filter((item) => item.status === 'active')
    .map(({ id, name }) => ({ value: id, label: name }))
}
function MemberEditor({
  house,
  update,
  member,
}: { member?: HouseholdMember } & HouseActions) {
  const familyChoices = [
    { value: '', label: 'Sem núcleo' },
    ...house.families
      .filter((f) => !f.archived)
      .map(({ id, name }) => ({ value: id, label: name })),
  ]
  return (
    <SetupEditor
      title={member ? 'Editar vínculo' : 'Adicionar integrante'}
      schema={memberInfo}
      description="Inclua só os dados mínimos dos dependentes. Convites são registros locais nesta demonstração."
      fields={[
        field('name', 'Nome de exibição'),
        field('kind', 'Tipo de integrante', 'select', options(kinds)),
        field('role', 'Papel na comunidade', 'select', options(roles)),
        field('familyId', 'Núcleo familiar', 'select', familyChoices),
        field('status', 'Situação', 'select', options(statuses)),
        field('joined', 'Data de entrada', 'date'),
        field('left', 'Data de saída', 'date'),
      ]}
      defaults={
        member
          ? memberInfo.parse(member)
          : {
              name: '',
              kind: 'adult',
              role: 'resident',
              familyId: '',
              status: 'active',
              joined: '',
              left: '',
            }
      }
      onSave={(data) =>
        update((next) => {
          requireAdmin(next)
          if (data.familyId) validateTargets(next, [data.familyId], 'families')
          if (
            data.familyId &&
            next.families.find((f) => f.id === data.familyId)?.archived
          )
            throw new Error('Selecione um núcleo ativo.')
          if (data.joined && data.left && data.left < data.joined)
            throw new Error('A saída deve ser posterior à entrada.')
          const isOwner = member?.userId === LOCAL_USER
          if (
            isOwner &&
            (data.role !== 'owner' ||
              data.status !== 'active' ||
              data.kind !== 'adult')
          )
            throw new Error(
              'O vínculo responsável deve permanecer ativo e adulto.',
            )
          if (!isOwner && data.role === 'owner')
            throw new Error(
              'A transferência da propriedade da comunidade não está disponível.',
            )
          if (data.kind !== 'adult' && ['admin', 'owner'].includes(data.role))
            throw new Error('Papéis administrativos exigem um vínculo adulto.')
          if (
            member &&
            data.status !== 'active' &&
            next.occupancies.some(
              (item) =>
                !item.endedAt &&
                item.kind !== 'family' &&
                item.targets.includes(member.id),
            )
          )
            throw new Error(
              'Encerre as ocupações deste integrante antes de inativar o vínculo.',
            )
          if (
            member &&
            (member.familyId !== data.familyId || data.status !== 'active')
          )
            next.families.forEach((f) => {
              f.leaders = f.leaders.filter((id) => id !== member.id)
            })
          put(next.members, {
            ...data,
            id: member?.id ?? newId(),
            householdId: next.id,
            userId: member?.userId,
          })
        })
      }
    />
  )
}
export function MembersPage() {
  const { user } = useAuth()
  return user ? <DirectoryMembers /> : <LocalMembersPage />
}

function LocalMembersPage() {
  const { memberId } = useParams()
  return (
    <HouseGate
      title="Moradores"
      description="Gerencie vínculos, papéis e dependentes."
    >
      {({ house, update }) => {
        const member = house.members.find(({ id }) => id === memberId)
        if (memberId && !member)
          return <p role="status">Integrante não encontrado.</p>
        if (member)
          return (
            <section className="card">
              <h2 className="section-title">{member.name}</h2>
              <p className="muted mb-4">
                {kinds[member.kind]} · {roles[member.role]} ·{' '}
                {statuses[member.status]}
              </p>
              <MemberEditor house={house} update={update} member={member} />
              <Link className="text-link ml-4" to="/house/members">
                Todos os moradores
              </Link>
            </section>
          )
        return (
          <section className="card">
            <MemberEditor house={house} update={update} />
            <Link className="text-link ml-4" to="/house/families">
              Definir núcleos
            </Link>
            <ul className="divided-list mt-3">
              {house.members.map((item) => (
                <li key={item.id} className="flex-wrap">
                  <div className="flex items-center gap-3">
                    <MemberAvatar name={item.name} />
                    <div>
                      <strong>{item.name}</strong>
                      <p className="muted text-xs">
                        {kinds[item.kind]} · {statuses[item.status]}
                        {item.familyId &&
                          ' · ' +
                            (house.families.find(
                              ({ id }) => id === item.familyId,
                            )?.name ?? '')}
                      </p>
                    </div>
                  </div>
                  <Link className="text-link" to={'/house/members/' + item.id}>
                    Ver vínculo
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      }}
    </HouseGate>
  )
}
