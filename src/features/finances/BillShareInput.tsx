import { useState } from 'react'

export function BillShareInput({
  name,
  cents,
  onChange,
}: {
  name: string
  cents: number
  onChange: (cents: number | undefined) => void
}) {
  const [editing, setEditing] = useState<string>()
  return (
    <div className="bill-share-input">
      <span aria-hidden="true">R$</span>
      <input
        aria-label={`Cota de ${name}, em reais`}
        inputMode="decimal"
        value={editing ?? (cents / 100).toFixed(2).replace('.', ',')}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={() => setEditing(undefined)}
        onChange={(event) => {
          const value = event.target.value
          if (!/^\d{0,7}(?:[,.]\d{0,2})?$/.test(value)) return
          setEditing(value)
          const [reais = '', fraction = ''] = value.split(/[,.]/)
          onChange(
            /\d/.test(value)
              ? Number(reais) * 100 + Number(fraction.padEnd(2, '0'))
              : undefined,
          )
        }}
      />
    </div>
  )
}
