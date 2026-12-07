import { useState } from 'react'
import { ChevronRight, Copy, Plus, UsersRound } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { FormActions } from '@/components/common/FormActions'
import { SetupEditor, field } from '@/components/common/SetupEditor'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { formatCellphone } from '@/lib/brazilian-formats'
import {
  directoryMember,
  memberDraft,
  type DirectoryMember,
} from './member-access-schema'
import { useHouseDirectory } from './use-house-directory'

const membersPath = '/house/members'
const fields = [field('name', 'Nome'), field('phone', 'Celular com DDD', 'tel')]
const statuses = {
  pending: 'Convite pendente',
  active: 'Ativo',
  reset: 'Redefinição pendente',
}

function ResidentList({ members }: { members: DirectoryMember[] }) {
  return (
    <ul className="resident-list">
      {members.map((member) => (
        <li key={member.id}>
          <Link to={membersPath + '/' + member.id} className="resident-row">
            <MemberAvatar name={member.name} src={member.avatar} />
            <span className="resident-label">
              <strong>{member.name}</strong>
              <small className="muted">{statuses[member.status]}</small>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ResetPassword({
  onReset,
  pending,
}: {
  onReset: () => Promise<unknown>
  pending: boolean
}) {
  const title = pending ? 'Gerar novo convite' : 'Redefinir senha'
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <Dialog
      title={title}
      description={
        pending
          ? 'O novo código substitui o convite anterior.'
          : 'A senha provisória será 123456. O morador usará o novo código no Primeiro acesso e terá de criar outra senha para entrar.'
      }
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setOpen(next)
          setError('')
        }
      }}
      trigger={<Button variant="outline">{title}</Button>}
    >
      <form
        className="entry-form"
        onSubmit={async (event) => {
          event.preventDefault()
          setBusy(true)
          try {
            await onReset()
            setOpen(false)
            toast.success('Novo código gerado.')
          } catch (failure) {
            setError(
              failure instanceof Error
                ? failure.message
                : 'Não foi possível gerar um código.',
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <FormActions
          onCancel={() => setOpen(false)}
          busy={busy}
          label={title}
          busyLabel="Gerando código…"
        />
      </form>
    </Dialog>
  )
}

export function DirectoryMembers() {
  const [updatingManager, setUpdatingManager] = useState(false)
  const { memberId } = useParams()
  const navigate = useNavigate()
  const { query, mutate, user } = useHouseDirectory()
  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  const { members, groups, admin } = query.data
  const selected = members.find(({ id }) => id === memberId)
  const managerAction = selected && (
    <Button
      variant="outline"
      disabled={!admin || user?.uid === selected.id || updatingManager}
      onClick={async () => {
        setUpdatingManager(true)
        try {
          await mutate({
            action: 'set-manager',
            data: { id: selected.id, manager: !selected.admin },
          })
          toast.success(
            selected.admin
              ? 'Perfil de gestor removido.'
              : 'Perfil de gestor concedido.',
          )
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Não foi possível atualizar o perfil.',
          )
        } finally {
          setUpdatingManager(false)
        }
      }}
    >
      {selected.admin ? 'Remover gestor' : 'Tornar gestor'}
    </Button>
  )
  const ungrouped = members.filter(
    ({ id }) => !groups.some((group) => group.members.includes(id)),
  )

  if (memberId)
    return (
      <>
        <PageHeader title={selected?.name ?? 'Morador'} backTo={membersPath} />
        {selected ? (
          <section className="card narrow-panel resident-detail">
            <div className="resident-row">
              <MemberAvatar name={selected.name} src={selected.avatar} />
              <span className="resident-label">
                <strong>{selected.name}</strong>
                <small className="muted">
                  {statuses[selected.status]}
                  {selected.admin ? ' · Gestor' : ''}
                </small>
              </span>
            </div>
            {selected.phone && (
              <p>
                <strong>Celular </strong>
                {formatCellphone(selected.phone)}
              </p>
            )}
            {selected.code && (
              <div className="resident-invite">
                <div>
                  <span>Código do convite</span>
                  <strong>{selected.code}</strong>
                </div>
                <Button
                  variant="outline"
                  aria-label="Copiar código"
                  onClick={() =>
                    void navigator.clipboard.writeText(selected.code!).then(
                      () => toast.success('Código copiado.'),
                      () => toast.error('Não foi possível copiar.'),
                    )
                  }
                >
                  <Copy size={16} aria-hidden="true" /> Copiar
                </Button>
              </div>
            )}
            {!admin && <div className="form-actions">{managerAction}</div>}
            {admin && (
              <div className="form-actions">
                {(!selected.admin || selected.status !== 'active') && (
                  <ResetPassword
                    pending={selected.status !== 'active'}
                    onReset={() =>
                      mutate({ action: 'reset', data: { id: selected.id } })
                    }
                  />
                )}
                <SetupEditor
                  title="Editar morador"
                  description=""
                  fields={fields}
                  schema={memberDraft}
                  leadingAction={managerAction || undefined}
                  defaults={{
                    name: selected.name,
                    phone: selected.phone ?? '',
                  }}
                  onSave={(data) =>
                    mutate({
                      action: 'edit',
                      data: { id: selected.id, ...data },
                    })
                  }
                />
              </div>
            )}
          </section>
        ) : (
          <p role="status">Morador não encontrado.</p>
        )}
      </>
    )

  return (
    <>
      <PageHeader title="Moradores" backTo="/house" />
      <div className="profile-links">
        {admin && (
          <>
            <SetupEditor
              title="Adicionar morador"
              description=""
              fields={fields}
              schema={memberDraft}
              defaults={{ name: '', phone: '' }}
              trigger={
                <Button>
                  <Plus size={18} aria-hidden="true" /> Adicionar morador
                </Button>
              }
              onSave={async (data) => {
                const member = directoryMember.parse(
                  await mutate({ action: 'add', data }),
                )
                void navigate(membersPath + '/' + member.id)
              }}
            />
            <ShortcutCard
              to="/house/families"
              title="Definir núcleos"
              icon={UsersRound}
              tone="purple"
              layout="row"
            />
          </>
        )}
        {groups.map((group) => (
          <section key={group.id} className="card resident-group">
            <h2 className="section-title">{group.name}</h2>
            <ResidentList
              members={members.filter(({ id }) => group.members.includes(id))}
            />
          </section>
        ))}
        {!!ungrouped.length && (
          <section className="card resident-group">
            <h2 className="section-title">Sem núcleo</h2>
            <ResidentList members={ungrouped} />
          </section>
        )}
        {!members.length && (
          <p className="muted" role="status">
            Nenhum morador cadastrado.
          </p>
        )}
      </div>
    </>
  )
}
