import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { FormActions } from '@/components/common/FormActions'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { useSetup } from '@/features/onboarding/use-setup'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { Button } from '@/components/ui/Button'
import { avatarInterval, avatarReference } from '@/lib/avatar-reference'
import { formatDate } from '@/lib/format'
import { prepareAvatar } from './prepare-avatar'
import { personalSchema, photo, type UserProfile } from './profile-schema'

const schema = personalSchema.pick({ name: true, avatar: true })
type Fields = z.infer<typeof schema>

export function PersonalInfoForm({
  personal,
}: {
  personal:
    | (Pick<NonNullable<UserProfile['personal']>, 'name' | 'avatar'> & {
        avatarUpdatedAt?: number
      })
    | null
    | undefined
}) {
  const { save } = useSetup()
  const directory = useHouseDirectory()
  const navigate = useNavigate()
  const [preview, setPreview] = useState(personal?.avatar ?? '')
  const [failedPreview, setFailedPreview] = useState('')
  const [pendingPhoto, setPendingPhoto] =
    useState<Awaited<ReturnType<typeof prepareAvatar>>>()
  const [preparing, setPreparing] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const nextUpload = personal?.avatarUpdatedAt
    ? personal.avatarUpdatedAt + avatarInterval
    : 0
  const cooldown = nextUpload > Date.now()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: personal?.name ?? '',
      avatar:
        personal?.avatar && !avatarReference.test(personal.avatar)
          ? personal.avatar
          : '',
    },
  })

  return (
    <form
      className="entry-form card narrow-panel"
      noValidate
      onSubmit={handleSubmit(async (data) => {
        try {
          if (directory.user) {
            await directory.mutate(
              pendingPhoto
                ? {
                    action: 'upload-avatar',
                    data: { name: data.name, image: pendingPhoto.imageData },
                  }
                : { action: 'profile', data: { name: data.name } },
            )
            setPendingPhoto(undefined)
          } else {
            await save((state) => {
              state.profile.personal = {
                preferred: '',
                birthDate: '',
                bio: '',
                occupation: '',
                modes: [],
                ...state.profile.personal,
                ...data,
              }
              const member = state.house?.members.find(
                (item) => item.userId === state.profile.userId,
              )
              if (member) member.name = data.name
            })
            setPreview(data.avatar)
          }
          reset(data)
          toast.success('Perfil salvo.')
        } catch (error) {
          setError('root', {
            message:
              error instanceof Error
                ? error.message
                : 'Não foi possível salvar o perfil. Tente novamente.',
          })
        }
      })}
    >
      <div className="profile-photo">
        <MemberAvatar
          key={
            pendingPhoto?.preview ??
            (directory.user ? personal?.avatar : preview)
          }
          name={personal?.name || 'Meu perfil'}
          src={
            pendingPhoto?.preview ??
            (directory.user ? personal?.avatar : preview)
          }
          onLoadingStatusChange={(status) => {
            if (status === 'error') setFailedPreview(preview)
            if (status === 'loaded') setFailedPreview('')
          }}
        />
      </div>
      {directory.user && (
        <div className="grid justify-items-center gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              setPreparing(true)
              try {
                setPendingPhoto(await prepareAvatar(file))
              } catch (error) {
                setError('root', {
                  message:
                    error instanceof Error
                      ? error.message
                      : 'Não foi possível preparar a foto.',
                })
              } finally {
                setPreparing(false)
              }
            }}
          />
          <Button
            variant="outline"
            disabled={cooldown || preparing || isSubmitting}
            onClick={() => fileInput.current?.click()}
          >
            {preparing ? 'Preparando foto…' : 'Alterar foto'}
          </Button>
          {cooldown && (
            <p className="muted text-center text-sm">
              Você pode trocar a foto novamente em{' '}
              {formatDate(new Date(nextUpload), "dd/MM/yyyy 'às' HH:mm")}.
            </p>
          )}
          {!cooldown && pendingPhoto && (
            <p className="muted text-sm">Toque em Salvar para enviar a foto.</p>
          )}
        </div>
      )}
      <label htmlFor="personal-name">Nome</label>
      <input
        id="personal-name"
        autoComplete="name"
        aria-invalid={!!errors.name}
        aria-describedby={errors.name ? 'personal-name-error' : undefined}
        {...register('name')}
      />
      {errors.name && (
        <p id="personal-name-error" role="alert" className="field-error">
          {errors.name.message}
        </p>
      )}
      {!directory.user && (
        <>
          <label htmlFor="personal-photo">URL da foto</label>
          <input
            id="personal-photo"
            inputMode="url"
            placeholder="https://exemplo.com/foto.jpg"
            aria-invalid={!!errors.avatar}
            aria-describedby={
              errors.avatar
                ? 'personal-photo-error'
                : preview && failedPreview === preview
                  ? 'personal-photo-load'
                  : undefined
            }
            {...register('avatar', {
              onBlur: (event) => {
                const parsed = photo.safeParse(event.target.value)
                if (parsed.success) setPreview(parsed.data)
              },
            })}
          />
          {errors.avatar && (
            <p id="personal-photo-error" role="alert" className="field-error">
              {errors.avatar.message}
            </p>
          )}
          {preview && failedPreview === preview && (
            <p id="personal-photo-load" className="muted text-sm" role="status">
              Não foi possível carregar a foto. Confira se o link abre a imagem
              diretamente.
            </p>
          )}
        </>
      )}
      {errors.root && (
        <p role="alert" className="field-error">
          {errors.root.message}
        </p>
      )}
      <FormActions
        onCancel={() => void navigate('/profile')}
        busy={isSubmitting || preparing}
      />
    </form>
  )
}
