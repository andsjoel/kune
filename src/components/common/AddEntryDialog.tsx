import { Select } from '@/components/ui/Select'
import { useId, useState, type ReactElement } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog } from '@/components/ui/Dialog'
import { FormActions } from './FormActions'

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Digite pelo menos dois caracteres.')
    .max(80, 'Use até 80 caracteres.'),
  category: z.string().min(1, 'Selecione uma categoria.'),
  amount: z.string().trim().max(32, 'Use até 32 caracteres.'),
})
type Entry = z.infer<typeof schema>

export function AddEntryDialog({
  trigger,
  title,
  description,
  categoryLabel,
  options,
  withAmount = false,
  onAdd,
}: {
  trigger: ReactElement
  title: string
  description: string
  categoryLabel: string
  options: readonly { value: string; label: string }[]
  withAmount?: boolean
  onAdd: (entry: Entry) => Promise<void>
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Entry>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', category: options[0]?.value ?? '', amount: '' },
  })

  function changeOpen(next: boolean) {
    if (!next) reset()
    setOpen(next)
  }
  function fieldError(field: keyof Entry) {
    const message = errors[field]?.message
    return (
      message && (
        <span id={id + field + '-error'} className="field-error" role="alert">
          {message}
        </span>
      )
    )
  }

  return (
    <Dialog
      trigger={trigger}
      title={title}
      description={description}
      open={open}
      onOpenChange={changeOpen}
    >
      <form
        className="entry-form"
        onSubmit={handleSubmit(async (entry) => {
          try {
            await onAdd(entry)
            changeOpen(false)
          } catch {
            /* Mutation hooks display the error and preserve the form. */
          }
        })}
      >
        <label htmlFor={id + 'title'}>Nome</label>
        <input
          id={id + 'title'}
          maxLength={80}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? id + 'title-error' : undefined}
          {...register('title')}
        />
        {fieldError('title')}
        <label htmlFor={id + 'category'}>{categoryLabel}</label>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Select
              id={id + 'category'}
              aria-invalid={!!errors.category}
              aria-describedby={
                errors.category ? id + 'category-error' : undefined
              }
              ref={field.ref}
              onBlur={field.onBlur}
              value={field.value}
              onValueChange={field.onChange}
              options={options}
            />
          )}
        />
        {fieldError('category')}
        {withAmount && (
          <>
            <label htmlFor={id + 'amount'}>
              Quantidade <span className="muted">(opcional)</span>
            </label>
            <input
              id={id + 'amount'}
              placeholder="Ex.: 2 kg"
              maxLength={32}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? id + 'amount-error' : undefined}
              {...register('amount')}
            />
            {fieldError('amount')}
          </>
        )}
        <FormActions
          onCancel={() => changeOpen(false)}
          busy={isSubmitting}
          label="Adicionar"
        />
      </form>
    </Dialog>
  )
}
