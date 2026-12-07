import { X } from 'lucide-react'
import { Dialog as Primitive } from 'radix-ui'
import type { ComponentProps, ReactNode } from 'react'

export function Dialog({
  trigger,
  title,
  description,
  subtitle,
  open,
  onOpenChange,
  onCloseAutoFocus,
  children,
}: {
  trigger: ReactNode
  title: string
  description?: string
  subtitle?: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: ComponentProps<
    typeof Primitive.Content
  >['onCloseAutoFocus']
  children: ReactNode
}) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <div className="dialog-layer">
          <Primitive.Overlay className="dialog-overlay" />
          <Primitive.Content
            className="dialog-content"
            onCloseAutoFocus={onCloseAutoFocus}
            {...(!description ? { 'aria-describedby': undefined } : {})}
          >
            <Primitive.Title className="section-title">{title}</Primitive.Title>
            {subtitle && (
              <p className="dialog-subtitle" aria-live="polite">
                {subtitle}
              </p>
            )}
            {description && (
              <Primitive.Description className="muted mt-2 mb-6">
                {description}
              </Primitive.Description>
            )}
            <Primitive.Close className="dialog-close" aria-label="Fechar">
              <X size={20} />
            </Primitive.Close>
            {children}
          </Primitive.Content>
        </div>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
