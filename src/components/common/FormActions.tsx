import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'

export function FormActions({
  onCancel,
  busy = false,
  label = 'Salvar',
  busyLabel = 'Salvando…',
  leadingAction,
}: {
  onCancel?: () => void
  busy?: boolean
  label?: string
  busyLabel?: string
  leadingAction?: ReactNode
}) {
  return (
    <div className="form-actions">
      {leadingAction && (
        <fieldset className="form-actions-leading" disabled={busy}>
          {leadingAction}
        </fieldset>
      )}
      {onCancel && (
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? busyLabel : label}
      </Button>
    </div>
  )
}
