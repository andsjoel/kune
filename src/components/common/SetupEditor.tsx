import { useId, useState, type ReactElement } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MaskedInput } from '@/components/ui/MaskedInput'
import { Select } from '@/components/ui/Select'
import { SearchSelect } from '@/components/ui/SearchSelect'
import { FormActions } from './FormActions'

export type Option = { value: string; label: string; leading?: ReactElement }
export const options = (items: Record<string, string>): Option[] =>
  Object.entries(items).map(([value, label]) => ({ value, label }))
export type Field = {
  searchable?: boolean
  step?: number
  name: string
  label: string
  type?:
    | 'text'
    | 'tel'
    | 'textarea'
    | 'select'
    | 'multi'
    | 'radio'
    | 'check'
    | 'date'
    | 'time'
    | 'datetime-local'
    | 'url'
  choices?: Option[] | ((values: Values) => Option[])
  appearance?: 'cards' | 'segments'
  columns?: 4 | 5 | 7
  hint?: string
  when?: (values: Values) => boolean
  onSelect?: (
    value: string,
    setValue: (name: string, value: Values[string]) => void,
  ) => void
}
type Values = Record<string, string | string[] | boolean>
export const field = (
  name: string,
  label: string,
  type?: Field['type'],
  choices?: Option[],
): Field => ({ name, label, type, choices })
export function SetupEditor<T>({
  title,
  fields,
  schema,
  defaults,
  onSave,
  trigger,
  leadingAction,
  steps,
  description = 'Os dados ficam neste navegador.',
}: {
  title: string
  fields: Field[]
  schema: z.ZodType<T>
  defaults: Values
  onSave: (value: T) => Promise<unknown>
  trigger?: ReactElement
  leadingAction?: ReactElement
  steps?: string[]
  description?: string
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [discardOpen, setDiscardOpen] = useState(false)
  const { control, register, handleSubmit, reset, watch, setValue, formState } =
    useForm<Values>()
  const { isDirty } = formState
  const values = watch()
  const visibleFields = fields.filter(
    (item) =>
      (!steps || (item.step ?? 0) === step) &&
      (!item.when || item.when(values)),
  )
  const validation = steps ? schema.safeParse(values) : undefined
  const canContinue =
    validation?.success !== false ||
    !validation.error.issues.some((issue) =>
      visibleFields.some((item) => item.name === issue.path[0]),
    )
  function onOpenChange(next: boolean) {
    if (formState.isSubmitting) return
    if (!next && isDirty) {
      setDiscardOpen(true)
      return
    }
    setError('')
    if (next) {
      reset(defaults)
      setStep(0)
    }
    setOpen(next)
  }
  return (
    <>
      <Dialog
        title={title}
        description={description}
        subtitle={steps && `Etapa ${step + 1} de ${steps.length}`}
        open={open}
        onOpenChange={onOpenChange}
        trigger={trigger ?? <Button variant="outline">{title}</Button>}
      >
        <form
          className="entry-form"
          noValidate
          onSubmit={handleSubmit(async (raw) => {
            if (steps && step < steps.length - 1) {
              if (!canContinue) return
              setError('')
              setStep(step + 1)
              return
            }
            const result = schema.safeParse(raw)
            if (!result.success) {
              const field = fields.find(
                (item) => item.name === result.error.issues[0]?.path[0],
              )
              if (steps) setStep(field?.step ?? 0)
              setError(
                result.error.issues
                  .map(
                    (issue) =>
                      (fields.find((f) => f.name === issue.path[0])?.label ??
                        'Formulário') +
                      ' — ' +
                      issue.message,
                  )
                  .join(' '),
              )
              return
            }
            try {
              await onSave(result.data)
              setOpen(false)
              toast.success('Alterações salvas.')
            } catch (failure) {
              setError(
                failure instanceof Error
                  ? failure.message
                  : 'Não foi possível salvar.',
              )
            }
          })}
        >
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          {visibleFields.map(
            ({
              name,
              label,
              type,
              choices: sourceChoices,
              searchable,
              hint,
              appearance,
              columns,
              onSelect,
            }) => {
              const inputId = id + name
              const Picker = searchable ? SearchSelect : Select
              const choices =
                typeof sourceChoices === 'function'
                  ? sourceChoices(values)
                  : sourceChoices
              if (type === 'multi' || type === 'radio')
                return (
                  <fieldset key={name} className="setup-fieldset">
                    <legend
                      className={
                        appearance === 'segments' ? 'sr-only' : undefined
                      }
                    >
                      {label}
                    </legend>
                    {hint && <p className="muted text-xs">{hint}</p>}
                    <Controller
                      control={control}
                      name={name}
                      render={({ field: input }) => {
                        const selected = Array.isArray(input.value)
                          ? input.value
                          : []
                        return (
                          <div
                            data-columns={columns}
                            className={
                              appearance === 'cards'
                                ? 'setup-choice-cards'
                                : appearance === 'segments'
                                  ? 'setup-segments'
                                  : 'setup-options'
                            }
                          >
                            {choices?.map((choice) => (
                              <label
                                key={choice.value}
                                className={
                                  appearance === 'cards'
                                    ? 'setup-choice-card'
                                    : appearance === 'segments'
                                      ? 'setup-segment'
                                      : 'setup-check'
                                }
                              >
                                <input
                                  type={type === 'radio' ? 'radio' : 'checkbox'}
                                  name={type === 'radio' ? inputId : undefined}
                                  className={
                                    appearance === 'cards' ||
                                    appearance === 'segments'
                                      ? 'sr-only'
                                      : undefined
                                  }
                                  checked={
                                    type === 'radio'
                                      ? input.value === choice.value
                                      : selected.includes(choice.value)
                                  }
                                  onBlur={input.onBlur}
                                  onChange={(event) => {
                                    input.onChange(
                                      type === 'radio'
                                        ? choice.value
                                        : event.target.checked
                                          ? [...selected, choice.value]
                                          : selected.filter(
                                              (value) => value !== choice.value,
                                            ),
                                    )
                                    if (type === 'radio')
                                      onSelect?.(choice.value, (key, value) =>
                                        setValue(key, value, {
                                          shouldDirty: true,
                                        }),
                                      )
                                  }}
                                />
                                {choice.leading}
                                <span>{choice.label}</span>
                                {appearance === 'cards' && (
                                  <span
                                    className="setup-choice-mark"
                                    aria-hidden="true"
                                  >
                                    <Check size={13} strokeWidth={3} />
                                  </span>
                                )}
                              </label>
                            ))}
                          </div>
                        )
                      }}
                    />
                  </fieldset>
                )
              const registration =
                type === 'tel' || type === 'select' ? undefined : register(name)
              if (type === 'check')
                return (
                  <label className="setup-check" key={name}>
                    <input type="checkbox" {...registration} />
                    {label}
                  </label>
                )
              return (
                <div key={name} className="grid gap-1">
                  <label htmlFor={inputId}>{label}</label>
                  {type === 'tel' ? (
                    <Controller
                      control={control}
                      name={name}
                      render={({ field: { value, onChange, ...input } }) => (
                        <MaskedInput
                          id={inputId}
                          aria-describedby={
                            hint ? inputId + '-hint' : undefined
                          }
                          {...input}
                          mask="cellphone"
                          value={typeof value === 'string' ? value : ''}
                          onValueChange={onChange}
                        />
                      )}
                    />
                  ) : type === 'select' ? (
                    <Controller
                      control={control}
                      name={name}
                      render={({ field: input }) => (
                        <Picker
                          id={inputId}
                          aria-describedby={
                            hint ? inputId + '-hint' : undefined
                          }
                          ref={input.ref}
                          onBlur={input.onBlur}
                          options={choices ?? []}
                          value={
                            typeof input.value === 'string' ? input.value : ''
                          }
                          onValueChange={(value) => {
                            input.onChange(value)
                            onSelect?.(value, (key, next) =>
                              setValue(key, next, { shouldDirty: true }),
                            )
                          }}
                        />
                      )}
                    />
                  ) : type === 'textarea' ? (
                    <textarea
                      id={inputId}
                      aria-describedby={hint ? inputId + '-hint' : undefined}
                      rows={3}
                      maxLength={1000}
                      {...registration}
                    />
                  ) : (
                    <input
                      id={inputId}
                      aria-describedby={hint ? inputId + '-hint' : undefined}
                      type={type ?? 'text'}
                      maxLength={1000}
                      {...registration}
                    />
                  )}
                  {hint && (
                    <span id={inputId + '-hint'} className="muted text-xs">
                      {hint}
                    </span>
                  )}
                </div>
              )
            },
          )}
          {error && (
            <a
              className="text-link"
              href="#main-content"
              onClick={(event) => {
                event.preventDefault()
                event.currentTarget
                  .closest('form')
                  ?.querySelector('[role=alert]')
                  ?.scrollIntoView?.()
              }}
            >
              Ver mensagem de validação
            </a>
          )}
          {steps ? (
            <div className="form-actions">
              <Button
                variant="outline"
                disabled={formState.isSubmitting}
                onClick={() => {
                  if (step === 0) onOpenChange(false)
                  else {
                    setError('')
                    setStep(step - 1)
                  }
                }}
              >
                {step > 0 && <ArrowLeft size={16} aria-hidden="true" />}
                {step === 0 ? 'Cancelar' : 'Voltar'}
              </Button>
              <Button
                type="submit"
                disabled={formState.isSubmitting || !canContinue}
              >
                {step < steps.length - 1
                  ? 'Continuar'
                  : formState.isSubmitting
                    ? 'Salvando…'
                    : 'Salvar'}
                {step < steps.length - 1 && (
                  <ArrowRight size={16} aria-hidden="true" />
                )}
              </Button>
            </div>
          ) : (
            <FormActions
              onCancel={() => onOpenChange(false)}
              busy={formState.isSubmitting}
              leadingAction={leadingAction}
            />
          )}
        </form>
      </Dialog>
      <Dialog
        trigger={null}
        title="Descartar alterações?"
        description="As alterações ainda não foram salvas."
        open={discardOpen}
        onOpenChange={setDiscardOpen}
      >
        <div className="form-actions">
          <Button variant="outline" onClick={() => setDiscardOpen(false)}>
            Continuar editando
          </Button>
          <Button
            onClick={() => {
              setDiscardOpen(false)
              setOpen(false)
            }}
          >
            Descartar
          </Button>
        </div>
      </Dialog>
    </>
  )
}

export async function runSetupAction(action: () => Promise<unknown>) {
  try {
    await action()
    toast.success('Alterações salvas.')
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : 'Não foi possível salvar.',
    )
  }
}
