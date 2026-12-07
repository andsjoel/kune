import { useState, type FormEvent, type ReactNode } from 'react'
import { Check, UsersRound } from 'lucide-react'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Select } from '@/components/ui/Select'
import type { HouseDirectory } from '@/features/members/member-access-schema'
import { digitsOnly } from '@/lib/brazilian-formats'
import { formatMoney } from '@/lib/format'
import { divideBill, divisionSummary } from './bill-division'
import { BillShareInput } from './BillShareInput'
import {
  billDraft,
  billFrequencies,
  billWeekdays,
  type Bill,
  type BillDraft,
} from './bill-schema'

const frequencies = Object.entries(billFrequencies).map(([value, label]) => ({
  value,
  label,
}))
const weekdays = [
  { value: '', label: 'Sem vencimento' },
  ...Object.entries(billWeekdays).map(([value, label]) => ({ value, label })),
]
const defaults: BillDraft = {
  name: '',
  cents: 0,
  frequency: 'monthly',
  division: 'members',
  shares: [],
}

export function BillEditor({
  bill,
  directory,
  trigger,
  onSave,
}: {
  bill?: Bill
  directory: HouseDirectory
  trigger: ReactNode
  onSave: (draft: Bill | BillDraft) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const { id, ...initial } = bill ?? { ...defaults, id: undefined }
  const [draft, setDraft] = useState<BillDraft>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const byGroup = draft.division === 'groups'
  const knownTargets = byGroup ? directory.groups : directory.members
  const unknownTargets = draft.shares.filter(
    ({ targetId }) => !knownTargets.some(({ id }) => targetId === id),
  )
  const targets = [
    ...knownTargets,
    ...unknownTargets.map(({ targetId }) => ({
      id: targetId,
      name: 'Participante removido',
    })),
  ]
  const portions = divideBill(draft)
  const valid = billDraft.safeParse(draft)
  const divisionError =
    !valid.success && portions.length > 0
      ? valid.error.issues.find(({ path }) => path[0] === 'shares')?.message
      : undefined
  const { dueDate, frequency } = draft
  const day = dueDate && 'day' in dueDate ? dueDate.day : 0
  const month = dueDate && 'month' in dueDate ? dueDate.month : 0
  const invalidDate =
    !valid.success &&
    valid.error.issues.some(({ path }) => path[0] === 'dueDate')

  function setDueDate(dueDate: BillDraft['dueDate']) {
    setDraft((current) => ({ ...current, dueDate }))
  }

  function toggleTarget(targetId: string) {
    setDraft((current) => ({
      ...current,
      shares: current.shares.some((share) => share.targetId === targetId)
        ? current.shares.filter((share) => share.targetId !== targetId)
        : [...current.shares, { targetId }],
    }))
  }

  function setShare(targetId: string, fixedCents: number | undefined) {
    setDraft((current) => ({
      ...current,
      shares: current.shares.map((share) =>
        share.targetId === targetId
          ? fixedCents === undefined
            ? { targetId }
            : { targetId, fixedCents }
          : share,
      ),
    }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !valid.success) return
    setSaving(true)
    setError('')
    try {
      await onSave(id ? { ...valid.data, id } : valid.data)
      setOpen(false)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar a conta.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      trigger={trigger}
      title={bill ? 'Editar conta' : 'Nova conta'}
      open={open}
      onOpenChange={(next) => {
        if (saving) return
        if (next) {
          setDraft(initial)
          setError('')
        }
        setOpen(next)
      }}
    >
      <form className="entry-form mt-5" onSubmit={submit}>
        <label>
          Nome da conta
          <input
            placeholder="Aluguel, energia ou internet"
            maxLength={100}
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
        </label>
        <label>
          Valor da conta
          <input
            inputMode="numeric"
            placeholder="R$ 0,00"
            value={draft.cents ? formatMoney(draft.cents) : ''}
            onChange={(event) =>
              setDraft({
                ...draft,
                cents: Number(digitsOnly(event.target.value).slice(0, 9)),
              })
            }
          />
        </label>
        <label>
          Frequência
          <Select
            value={draft.frequency}
            options={frequencies}
            onValueChange={(value) => {
              if (Object.hasOwn(billFrequencies, value))
                setDraft({
                  ...draft,
                  frequency: value as BillDraft['frequency'],
                  dueDate:
                    value === draft.frequency ? draft.dueDate : undefined,
                })
            }}
          />
        </label>
        <fieldset>
          <legend className="mb-2 font-bold">Vencimento (opcional)</legend>
          {frequency === 'weekly' ? (
            <label>
              Dia da semana
              <Select
                options={weekdays}
                value={dueDate && 'weekday' in dueDate ? dueDate.weekday : ''}
                onValueChange={(value) => {
                  if (!value) setDueDate(undefined)
                  else if (Object.hasOwn(billWeekdays, value))
                    setDueDate({ weekday: value as keyof typeof billWeekdays })
                }}
              />
            </label>
          ) : frequency === 'monthly' || frequency === 'yearly' ? (
            <div
              className={
                frequency === 'yearly' ? 'grid grid-cols-2 gap-3' : undefined
              }
            >
              <label>
                Dia do mês
                <input
                  inputMode="numeric"
                  placeholder="DD"
                  value={day || ''}
                  onChange={(event) => {
                    const nextDay = Number(
                      digitsOnly(event.target.value).slice(0, 2),
                    )
                    setDueDate(
                      frequency === 'yearly'
                        ? nextDay || month
                          ? { day: nextDay, month }
                          : undefined
                        : nextDay
                          ? { day: nextDay }
                          : undefined,
                    )
                  }}
                />
              </label>
              {frequency === 'yearly' && (
                <label>
                  Mês
                  <input
                    inputMode="numeric"
                    placeholder="MM"
                    value={month || ''}
                    onChange={(event) => {
                      const nextMonth = Number(
                        digitsOnly(event.target.value).slice(0, 2),
                      )
                      setDueDate(
                        day || nextMonth
                          ? { day, month: nextMonth }
                          : undefined,
                      )
                    }}
                  />
                </label>
              )}
            </div>
          ) : (
            <label>
              {frequency === 'biweekly'
                ? 'Data do primeiro pagamento'
                : 'Data do pagamento'}
              <input
                type="date"
                value={dueDate && 'date' in dueDate ? dueDate.date : ''}
                onChange={(event) =>
                  setDueDate(
                    event.target.value
                      ? { date: event.target.value }
                      : undefined,
                  )
                }
              />
            </label>
          )}
          {month > 0 && frequency !== 'monthly' && frequency !== 'yearly' && (
            <div className="bill-line mt-2 flex-wrap">
              <p className="muted">
                Data anterior: {String(day).padStart(2, '0')}/
                {String(month).padStart(2, '0')}
              </p>
              <Button variant="ghost" onClick={() => setDueDate(undefined)}>
                Limpar data anterior
              </Button>
            </div>
          )}
          {frequency === 'monthly' && day >= 29 && day <= 31 && (
            <p className="muted mt-2">
              Em meses mais curtos, vale o último dia do mês.
            </p>
          )}
          {invalidDate && (
            <p className="text-error mt-2">
              {frequency === 'yearly'
                ? 'Informe um dia e um mês válidos.'
                : 'Informe um vencimento válido.'}
            </p>
          )}
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-bold">Dividir por</legend>
          <div className="setup-segments">
            {(
              [
                ['members', 'Moradores'],
                ['groups', 'Núcleos'],
              ] as const
            ).map(([division, label]) => (
              <label key={division} className="setup-segment">
                <input
                  className="sr-only"
                  type="radio"
                  name="division"
                  checked={draft.division === division}
                  onChange={() => setDraft({ ...draft, division, shares: [] })}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-bold">
            {byGroup ? 'Núcleos participantes' : 'Quem paga'}
          </legend>
          {!targets.length && (
            <p className="muted">
              {byGroup
                ? 'Cadastre um núcleo em Nossa casa.'
                : 'Nenhum morador cadastrado.'}
            </p>
          )}
          <div className="setup-choice-cards" data-columns="4">
            {targets.map((target) => (
              <label key={target.id} className="setup-choice-card">
                <input
                  className="sr-only"
                  type="checkbox"
                  checked={draft.shares.some(
                    ({ targetId }) => targetId === target.id,
                  )}
                  onChange={() => toggleTarget(target.id)}
                />
                {byGroup ? (
                  <UsersRound size={20} aria-hidden="true" />
                ) : (
                  <MemberAvatar
                    name={target.name}
                    src={
                      directory.members.find(({ id }) => id === target.id)
                        ?.avatar
                    }
                    decorative
                  />
                )}
                <span>{target.name}</span>
                <span className="setup-choice-mark" aria-hidden="true">
                  <Check size={12} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {!!portions.length && (
          <div className="card bill-preview" aria-label="Prévia da divisão">
            <p className="font-bold">Divisão da conta</p>
            <p className="muted" aria-live="polite">
              {divisionSummary(portions)}
            </p>
            <ul className="divided-list">
              {portions.map(({ targetId, cents, fixedCents }) => {
                const name =
                  targets.find(({ id }) => id === targetId)?.name ??
                  'Participante'
                return (
                  <li key={targetId}>
                    <div className="min-w-0 wrap-anywhere">
                      <span className="block">{name}</span>
                      {fixedCents !== undefined && (
                        <Button
                          variant="ghost"
                          className="bill-share-reset"
                          aria-label={`Voltar cota de ${name} ao automático`}
                          onClick={() => setShare(targetId, undefined)}
                        >
                          Usar automático
                        </Button>
                      )}
                    </div>
                    <BillShareInput
                      name={name}
                      cents={cents}
                      onChange={(value) => setShare(targetId, value)}
                    />
                  </li>
                )
              })}
            </ul>
            {divisionError && (
              <p role="alert" className="text-error">
                {divisionError}
              </p>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="text-error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => setOpen(false)}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={saving || !valid.success}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
