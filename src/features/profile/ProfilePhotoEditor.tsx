import { useRef, useState } from 'react'
import { Camera, Clock3, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { avatarInterval } from '@/lib/avatar-reference'
import { formatDate } from '@/lib/format'
import { prepareAvatar } from './prepare-avatar'

export function ProfilePhotoEditor({
  name,
  avatar,
  updatedAt,
}: {
  name: string
  avatar?: string
  updatedAt?: number
}) {
  const { mutate } = useHouseDirectory()
  const [open, setOpen] = useState(false)
  const [pending, setPending] =
    useState<Awaited<ReturnType<typeof prepareAvatar>>>()
  const [preparing, setPreparing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const nextUpload = updatedAt ? updatedAt + avatarInterval : 0
  const cooldown = nextUpload > Date.now()
  function changeOpen(next: boolean) {
    if (saving || preparing) return
    if (!next) {
      setError('')
      setPending(undefined)
    }
    setOpen(next)
  }
  return (
    <div className="profile-photo-frame">
      <MemberAvatar name={name} src={avatar} />
      <Dialog
        title="Editar foto"
        open={open}
        onOpenChange={changeOpen}
        trigger={
          <Button
            className="personal-profile-edit"
            size="icon"
            aria-label="Editar foto"
          >
            <Pencil size={16} />
          </Button>
        }
      >
        <div className="personal-profile-form grid gap-3">
          <div className="profile-photo">
            <MemberAvatar
              name={name}
              src={pending?.preview ?? avatar}
              decorative
            />
          </div>
          <div className="personal-photo-notice">
            <Clock3 size={18} aria-hidden="true" />
            <p>
              {cooldown ? (
                <>
                  Você pode trocar sua foto novamente em{' '}
                  <strong>
                    {formatDate(new Date(nextUpload), "dd/MM/yyyy 'às' HH:mm")}
                  </strong>
                  .
                </>
              ) : (
                <>
                  Você já pode trocar sua foto. Depois de salvar, a próxima
                  troca fica disponível em sete dias.
                </>
              )}
            </p>
          </div>
          {!cooldown && (
            <>
              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={async (event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (!file) return
                  setPreparing(true)
                  setError('')
                  try {
                    setPending(await prepareAvatar(file))
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : 'Não foi possível preparar a foto.',
                    )
                  } finally {
                    setPreparing(false)
                  }
                }}
              />
              <Button
                variant="outline"
                className="justify-self-center"
                disabled={preparing || saving}
                onClick={() => input.current?.click()}
              >
                <Camera size={17} />{' '}
                {preparing
                  ? 'Preparando foto…'
                  : pending
                    ? 'Escolher outra foto'
                    : 'Escolher foto'}
              </Button>
            </>
          )}
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button
              variant="outline"
              disabled={preparing || saving}
              onClick={() => changeOpen(false)}
            >
              {cooldown ? 'Fechar' : 'Cancelar'}
            </Button>
            {!cooldown && (
              <Button
                disabled={!pending || preparing || saving}
                onClick={async () => {
                  if (!pending) return
                  setSaving(true)
                  setError('')
                  try {
                    await mutate({
                      action: 'upload-avatar',
                      data: { image: pending.imageData },
                    })
                    setPending(undefined)
                    setOpen(false)
                    toast.success('Foto atualizada.')
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : 'Não foi possível salvar a foto.',
                    )
                  } finally {
                    setSaving(false)
                  }
                }}
              >
                {saving ? 'Salvando…' : 'Salvar foto'}
              </Button>
            )}
          </div>
        </div>
      </Dialog>
    </div>
  )
}
