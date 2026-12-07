import { useRef } from 'react'
import { Pencil, Plus, UsersRound } from 'lucide-react'
import { RemoveButton } from '@/components/common/RemoveButton'
import { PageHeader } from '@/components/common/PageHeader'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { SetupEditor, field, type Field } from '@/components/common/SetupEditor'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'

import { ResidentAvatars } from '@/features/members/ResidentAvatars'
import { groupDraft } from '@/features/members/member-access-schema'
import { useHouseDirectory } from '@/features/members/use-house-directory'

export function DirectoryGroups() {
  const { query, mutate } = useHouseDirectory()
  const addGroup = useRef<HTMLButtonElement>(null)
  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  const { groups, members, admin } = query.data
  const fields: Field[] = [
    field('name', 'Nome do núcleo'),
    {
      name: 'members',
      label: 'Moradores',
      type: 'multi',
      appearance: 'cards',
      choices: members.map(({ id, name, avatar }) => ({
        value: id,
        label: name,
        leading: <MemberAvatar name={name} src={avatar} decorative />,
      })),
    },
  ]
  return (
    <>
      <PageHeader title="Núcleos" backTo="/house/members" />
      <div className="profile-links">
        {groups.map((group) => {
          const residents = members.filter(({ id }) =>
            group.members.includes(id),
          )
          const content = (
            <>
              <span className="module-icon" data-tone="purple">
                <UsersRound size={21} aria-hidden="true" />
              </span>
              <div className="resident-label">
                <strong>{group.name}</strong>
                <ResidentAvatars members={residents} />
              </div>
            </>
          )
          return admin ? (
            <section className="card resident-group-row" key={group.id}>
              {content}
              <SetupEditor
                title={'Editar ' + group.name}
                description=""
                fields={fields}
                schema={groupDraft}
                defaults={{ name: group.name, members: group.members }}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={'Editar ' + group.name}
                  >
                    <Pencil size={19} aria-hidden="true" />
                  </Button>
                }
                onSave={(data) =>
                  mutate({
                    action: 'save-group',
                    data: { id: group.id, ...data },
                  })
                }
              />
              <RemoveButton
                description="Os moradores desse núcleo vão aparecer em Sem núcleo."
                label="Excluir núcleo"
                success="Núcleo excluído."
                name={group.name}
                remove={() =>
                  mutate({ action: 'remove-group', data: { id: group.id } })
                }
                focusAfterRemoval={() => addGroup.current?.focus()}
              />
            </section>
          ) : (
            <section className="card resident-group-row" key={group.id}>
              {content}
            </section>
          )
        })}
        {admin && (
          <SetupEditor
            title="Adicionar núcleo"
            description=""
            fields={fields}
            schema={groupDraft}
            defaults={{ name: '', members: [] }}
            trigger={
              <button
                ref={addGroup}
                type="button"
                className="card resident-group-row resident-add"
              >
                <span className="module-icon" data-tone="purple">
                  <UsersRound size={21} aria-hidden="true" />
                </span>
                <strong className="resident-label">Adicionar núcleo</strong>
                <Plus size={20} aria-hidden="true" />
              </button>
            }
            onSave={(data) => mutate({ action: 'save-group', data })}
          />
        )}
      </div>
    </>
  )
}
