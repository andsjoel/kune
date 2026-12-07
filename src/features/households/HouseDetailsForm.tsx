import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormActions } from '@/components/common/FormActions'
import { MaskedInput } from '@/components/ui/MaskedInput'
import {
  houseDetails,
  type HouseDirectory,
} from '@/features/members/member-access-schema'

type Details = HouseDirectory['house']

export function HouseDetailsForm({
  details,
  onSave,
}: {
  details: Details
  onSave?: (data: Details) => Promise<unknown>
}) {
  const navigate = useNavigate()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<Details>({ defaultValues: details })
  const fields = [
    { key: 'name', label: 'Nome da casa' },
    {
      key: 'zip',
      label: 'CEP',
    },
    { key: 'address', label: 'Endereço', autoComplete: 'street-address' },
    { key: 'district', label: 'Bairro' },
    { key: 'started', label: 'Data de início', type: 'date' },
  ] as const

  return (
    <form
      className="card narrow-panel entry-form"
      noValidate
      onSubmit={handleSubmit(async (raw) => {
        if (!onSave) return
        const result = houseDetails.safeParse(raw)
        if (!result.success) {
          for (const issue of result.error.issues)
            setError(issue.path[0] as keyof Details, { message: issue.message })
          return
        }
        try {
          await onSave(result.data)
          toast.success('Informações da casa salvas.')
          void navigate('/house', { replace: true })
        } catch (error) {
          setError('root', {
            message:
              error instanceof Error
                ? error.message
                : 'Não foi possível salvar.',
          })
        }
      })}
    >
      {fields.map(({ key, label, ...attrs }) => {
        const inputProps = {
          id: 'house-' + key,
          readOnly: !onSave,
          'aria-invalid': !!errors[key],
          'aria-describedby': errors[key] ? 'error-' + key : undefined,
          ...attrs,
        }
        return (
          <div className="grid gap-1" key={key}>
            <label htmlFor={'house-' + key}>{label}</label>
            {key === 'zip' ? (
              <Controller
                control={control}
                name="zip"
                render={({ field: { onChange, ...input } }) => (
                  <MaskedInput
                    {...inputProps}
                    {...input}
                    mask="cep"
                    onValueChange={onChange}
                  />
                )}
              />
            ) : (
              <input {...inputProps} {...register(key)} />
            )}
            {errors[key] && (
              <p className="field-error" id={'error-' + key} role="alert">
                {errors[key].message}
              </p>
            )}
          </div>
        )
      })}
      {errors.root && (
        <p className="field-error" role="alert">
          {errors.root.message}
        </p>
      )}
      {onSave && (
        <FormActions
          onCancel={() => void navigate('/house')}
          busy={isSubmitting}
        />
      )}
    </form>
  )
}
