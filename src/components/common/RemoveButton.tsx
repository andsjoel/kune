import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'

export function RemoveButton({
  name,
  description,
  label,
  success,
  remove,
  focusAfterRemoval,
}: {
  name: string
  description: string
  label: string
  success: string
  remove: () => Promise<unknown>
  focusAfterRemoval: () => void
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const removing = useRef(false)
  const title = 'Excluir ' + name

  return (
    <Dialog
      title={title}
      description={description}
      open={open}
      onOpenChange={(next) => {
        if (busy) return
        setError('')
        setOpen(next)
      }}
      onCloseAutoFocus={(event) => {
        if (!removing.current) return
        event.preventDefault()
        focusAfterRemoval()
      }}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive"
          aria-label={title}
        >
          <Trash2 size={19} aria-hidden="true" />
        </Button>
      }
    >
      <form
        className="entry-form"
        onSubmit={async (event) => {
          event.preventDefault()
          event.stopPropagation()
          if (removing.current) return
          removing.current = true
          setBusy(true)
          setError('')
          try {
            await remove()
            setOpen(false)
            toast.success(success)
          } catch (failure) {
            removing.current = false
            setError(
              failure instanceof Error
                ? failure.message
                : 'Não foi possível excluir. Tente novamente.',
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="outline"
            className="text-destructive"
            disabled={busy}
          >
            {busy ? 'Excluindo…' : label}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
