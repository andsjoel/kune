import type { ComponentPropsWithRef } from 'react'
import { digitsOnly, formatCellphone, formatCep } from '@/lib/brazilian-formats'

const formats = {
  cellphone: {
    format: formatCellphone,
    type: 'tel',
    autoComplete: 'tel-national',
    placeholder: '(61) 99999-9999',
  },
  cep: {
    format: formatCep,
    type: 'text',
    autoComplete: 'postal-code',
    placeholder: '00000-000',
  },
} as const

export function MaskedInput({
  mask,
  value,
  onValueChange,
  ...props
}: Omit<ComponentPropsWithRef<'input'>, 'type' | 'value' | 'onChange'> & {
  mask: keyof typeof formats
  value: string
  onValueChange: (value: string) => void
}) {
  const { format, ...defaults } = formats[mask]
  return (
    <input
      {...defaults}
      inputMode="numeric"
      {...props}
      value={format(value)}
      onChange={({ currentTarget: input, nativeEvent }) => {
        const raw = input.value
        const formatted = format(raw)
        if (raw !== formatted) {
          const prefix = raw.slice(0, input.selectionStart ?? raw.length)
          const removedDigits =
            digitsOnly(raw).length - digitsOnly(formatted).length
          const digitsBeforeCaret = Math.max(
            0,
            digitsOnly(prefix).length - removedDigits,
          )
          let cursor = 0
          let remaining = digitsBeforeCaret
          while (remaining > 0 && cursor < formatted.length) {
            if (/\d/.test(formatted[cursor])) remaining--
            cursor++
          }
          if (
            'inputType' in nativeEvent &&
            nativeEvent.inputType === 'deleteContentForward'
          ) {
            while (cursor < formatted.length && /\D/.test(formatted[cursor]))
              cursor++
          }
          input.value = formatted
          input.setSelectionRange(cursor, cursor)
        }
        onValueChange(formatted)
      }}
    />
  )
}
