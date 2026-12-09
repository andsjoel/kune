import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { FormActions } from '@/components/common/FormActions'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { useSetup } from '@/features/onboarding/use-setup'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { avatarReference } from '@/lib/avatar-reference'
import { ProfilePhotoEditor } from './ProfilePhotoEditor'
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
            await directory.mutate({
              action: 'profile',
              data: { name: data.name },
            })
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
        {directory.user ? (
          <ProfilePhotoEditor
            name={personal?.name || 'Meu perfil'}
            avatar={personal?.avatar}
            updatedAt={personal?.avatarUpdatedAt}
          />
        ) : (
          <MemberAvatar
            key={preview}
            name={personal?.name || 'Meu perfil'}
            src={preview}
            onLoadingStatusChange={(status) => {
              if (status === 'error') setFailedPreview(preview)
              if (status === 'loaded') setFailedPreview('')
            }}
          />
        )}
      </div>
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
        busy={isSubmitting}
      />
    </form>
  )
}
