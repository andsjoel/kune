import { useCallback, useId, useState, type FormEvent } from 'react'
import { CalendarClock, Clock3, Eye, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FormActions } from '@/components/common/FormActions'
import { useSetup } from '@/features/onboarding/use-setup'
import { newId, put } from '@/features/households/household-service'
import { scheduleSchema, weekDays, type UserProfile } from './profile-schema'

type Block = UserProfile['schedule'][number]
type Draft = Pick<Block, 'title' | 'days' | 'start' | 'end'>
const defaults: Draft = { title: '', days: [], start: '', end: '' }
const days = {
  mon: ['SEG', 'Segunda-feira'],
  tue: ['TER', 'Terça-feira'],
  wed: ['QUA', 'Quarta-feira'],
  thu: ['QUI', 'Quinta-feira'],
  fri: ['SEX', 'Sexta-feira'],
  sat: ['SÁB', 'Sábado'],
  sun: ['DOM', 'Domingo'],
} satisfies Record<Block['days'][number], readonly [string, string]>

function RoutineDays({ selected }: { selected: Block['days'] }) {
  return (
    <span className="routine-chips">
      {weekDays
        .filter((day) => selected.includes(day))
        .map((day) => (
          <span className="routine-chip" key={day} title={days[day][1]}>
            {days[day][0]}
          </span>
        ))}
    </span>
  )
}

function ScheduleCard({ block }: { block?: Block }) {
  const { save } = useSetup()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(!block)
  const [draft, setDraft] = useState<Draft>(block ?? defaults)
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)
  const focusTitle = useCallback(
    (input: HTMLInputElement | null) => input?.focus(),
    [],
  )

  function changeOpen(next: boolean) {
    if (busy) return
    setOpen(next)
    if (next) {
      setDraft(block ?? defaults)
      setEditing(!block)
      setErrors({})
      setSaveError('')
    }
  }
  function cancel() {
    if (!block) {
      changeOpen(false)
      return
    }
    setEditing(false)
    setDraft(block)
    setErrors({})
    setSaveError('')
  }
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined }))
  }
  function fieldError(field: keyof Draft) {
    return (
      errors[field] && (
        <p
          id={id + '-' + field + '-error'}
          className="field-error"
          role="alert"
        >
          {errors[field]}
        </p>
      )
    )
  }
  function fieldStatus(field: keyof Draft) {
    return {
      'aria-invalid': !!errors[field],
      'aria-describedby': errors[field]
        ? id + '-' + field + '-error'
        : undefined,
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setErrors({})
    setSaveError('')
    const result = scheduleSchema.safeParse({
      category: 'other',
      mode: '',
      blocksTasks: true,
      from: '',
      to: '',
      active: true,
      visibility: 'private',
      ...block,
      ...draft,
    })
    if (!result.success) {
      const issues = Object.fromEntries(
        result.error.issues.map((issue) => [issue.path[0], issue.message]),
      )
      setErrors(issues)
      const first = Object.keys(issues)[0]
      if (first && Object.hasOwn(draft, first))
        document.getElementById(id + '-' + first)?.focus()
      return
    }
    setBusy(true)
    try {
      await save((state) => {
        put(state.profile.schedule, {
          ...result.data,
          id: block?.id ?? newId(),
        })
      })
      toast.success('Rotina salva.')
      if (block) setEditing(false)
      else setOpen(false)
    } catch {
      setSaveError('Não foi possível salvar a rotina. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title={
        editing
          ? block
            ? 'Editar rotina'
            : 'Adicionar rotina'
          : (block?.title ?? '')
      }
      trigger={
        <button
          className={
            block ? 'card routine-card' : 'card routine-card routine-add'
          }
          type="button"
          aria-label={block ? 'Ver rotina ' + block.title : 'Adicionar rotina'}
        >
          <span className="routine-card-heading">
            <span className="module-icon" data-tone="purple">
              <CalendarClock size={20} aria-hidden="true" />
            </span>
            <strong>{block?.title ?? 'Adicionar rotina'}</strong>
            <span className="routine-card-action" aria-hidden="true">
              {block ? <Eye size={18} /> : <Plus size={20} />}
            </span>
          </span>
          {block && (
            <span className="routine-card-meta">
              <RoutineDays selected={block.days} />
              <span className="routine-time">
                <Clock3 size={15} aria-hidden="true" />
                {block.start} – {block.end}
              </span>
            </span>
          )}
        </button>
      }
    >
      {!editing && block ? (
        <div className="routine-details mt-4">
          <dl className="routine-details-grid">
            <div>
              <dt>Dias</dt>
              <dd>
                <RoutineDays selected={block.days} />
              </dd>
            </div>
            <div>
              <dt>Horário</dt>
              <dd>
                {block.start} às {block.end}
                {block.end < block.start ? ' do dia seguinte' : ''}
              </dd>
            </div>
          </dl>
          <div className="form-actions">
            <Button variant="outline" onClick={() => changeOpen(false)}>
              Fechar
            </Button>
            <Button
              onClick={() => {
                setDraft(block)
                setEditing(true)
              }}
            >
              Editar
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="entry-form mt-4"
          onSubmit={(event) => void submit(event)}
          noValidate
        >
          <label htmlFor={id + '-title'}>Nome da rotina</label>
          <input
            id={id + '-title'}
            ref={focusTitle}
            placeholder="Trabalho, aula ou estudo"
            maxLength={100}
            value={draft.title}
            onChange={(event) => update('title', event.target.value)}
            {...fieldStatus('title')}
          />
          {fieldError('title')}
          <fieldset className="setup-fieldset" {...fieldStatus('days')}>
            <legend>Dias da semana</legend>
            <div className="routine-week">
              {weekDays.map((day, index) => (
                <button
                  className="routine-day"
                  type="button"
                  key={day}
                  id={index === 0 ? id + '-days' : undefined}
                  aria-label={days[day][1]}
                  aria-pressed={draft.days.includes(day)}
                  onClick={() =>
                    update(
                      'days',
                      draft.days.includes(day)
                        ? draft.days.filter((value) => value !== day)
                        : [...draft.days, day],
                    )
                  }
                >
                  {days[day][0]}
                </button>
              ))}
            </div>
            {fieldError('days')}
          </fieldset>
          <div className="routine-hours">
            <div className="grid gap-1">
              <label htmlFor={id + '-start'}>De</label>
              <input
                id={id + '-start'}
                type="time"
                value={draft.start}
                onChange={(event) => update('start', event.target.value)}
                {...fieldStatus('start')}
              />
              {fieldError('start')}
            </div>
            <div className="grid gap-1">
              <label htmlFor={id + '-end'}>Até</label>
              <input
                id={id + '-end'}
                type="time"
                value={draft.end}
                onChange={(event) => update('end', event.target.value)}
                {...fieldStatus('end')}
              />
              {fieldError('end')}
            </div>
          </div>
          {draft.start && draft.end && draft.end < draft.start && (
            <p className="muted text-sm">Termina no dia seguinte.</p>
          )}
          {saveError && (
            <p className="field-error" role="alert">
              {saveError}
            </p>
          )}
          <FormActions onCancel={cancel} busy={busy} />
        </form>
      )}
    </Dialog>
  )
}

export function ScheduleCards({ blocks }: { blocks: Block[] }) {
  return (
    <div className="routine-grid">
      {blocks.map((block) => (
        <ScheduleCard key={block.id} block={block} />
      ))}
      <ScheduleCard />
    </div>
  )
}
