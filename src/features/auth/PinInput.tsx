import { useId, type CSSProperties } from 'react'

const length = 6

export function PinInput({
  label,
  value,
  onChange,
  error,
  disabled = false,
  autoComplete = 'new-password',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
  autoComplete?: 'new-password' | 'current-password'
}) {
  const id = useId()
  return (
    <div className="entry-form">
      <label htmlFor={id}>{label}</label>
      <div
        className="pin-field"
        data-complete={value.length === length}
        data-error={!!error}
      >
        <input
          id={id}
          type="password"
          inputMode="numeric"
          autoComplete={autoComplete}
          disabled={disabled}
          value={value}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-error' : undefined}
          onChange={(event) =>
            onChange(
              event.currentTarget.value.replace(/\D/g, '').slice(0, length),
            )
          }
          onPaste={(event) => {
            event.preventDefault()
            const pasted = event.clipboardData
              .getData('text')
              .replace(/\D/g, '')
            if (pasted) onChange(pasted.slice(0, length))
          }}
        />
        <div className="pin-dots" aria-hidden="true">
          {Array.from({ length }, (_, index) => (
            <span
              key={index}
              data-filled={index < value.length}
              style={
                {
                  '--pin-delay': (length - 1 - index) * 40 + 'ms',
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
      {error && (
        <p id={id + '-error'} role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
