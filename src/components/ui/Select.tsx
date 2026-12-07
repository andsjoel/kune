import type { ComponentPropsWithRef, ReactNode } from 'react'
import { Select as Primitive } from 'radix-ui'
import { Check, ChevronDown } from 'lucide-react'

const empty = '__empty_option__'

export function Select({
  options,
  value,
  onValueChange,
  disabled,
  ...props
}: Omit<
  ComponentPropsWithRef<typeof Primitive.Trigger>,
  'value' | 'onChange'
> & {
  options: readonly { value: string; label: string; leading?: ReactNode }[]
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <Primitive.Root
      value={
        value || (options.some((option) => option.value === '') ? empty : '')
      }
      disabled={disabled}
      onValueChange={(next) => onValueChange(next === empty ? '' : next)}
    >
      <Primitive.Trigger {...props} className="select-trigger">
        <Primitive.Value placeholder="Selecione" />
        <Primitive.Icon asChild>
          <ChevronDown size={17} aria-hidden="true" />
        </Primitive.Icon>
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          className="select-menu"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
        >
          <Primitive.Viewport>
            {options.map((option) => (
              <Primitive.Item
                className="select-option"
                key={option.value}
                value={option.value || empty}
                data-value={option.value}
              >
                <span className="flex items-center gap-2">
                  {option.leading}
                  <Primitive.ItemText>{option.label}</Primitive.ItemText>
                </span>
                <Primitive.ItemIndicator>
                  <Check size={16} />
                </Primitive.ItemIndicator>
              </Primitive.Item>
            ))}
          </Primitive.Viewport>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
