import { useState, type ComponentProps } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Dialog } from './Dialog'
import { Button } from './Button'
import type { Select } from './Select'

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')

export function SearchSelect({
  options,
  value,
  onValueChange,
  ...props
}: ComponentProps<typeof Select>) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const matches = options.filter(
    (option) =>
      option.value &&
      normalize(option.label).includes(normalize(search.trim())),
  )
  return (
    <Dialog
      title="Selecionar serviço"
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setSearch('')
      }}
      trigger={
        <button type="button" {...props} className="select-trigger">
          {options.find((option) => option.value === value)?.label ||
            'Selecione'}
          <ChevronDown size={17} aria-hidden="true" />
        </button>
      }
    >
      <div className="entry-form mt-3">
        <label htmlFor={props.id + '-search'}>Buscar serviço</label>
        <input
          id={props.id + '-search'}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <ul className="search-select-options">
          {matches.map((option) => (
            <li key={option.value}>
              <Button
                variant="ghost"
                className="w-full justify-between"
                onClick={() => {
                  onValueChange(option.value)
                  setOpen(false)
                }}
              >
                {option.label}
                {value === option.value && (
                  <Check size={16} aria-label="Selecionado" />
                )}
              </Button>
            </li>
          ))}
        </ul>
        {!matches.length && (
          <p className="muted" role="status">
            Nenhum serviço encontrado.
          </p>
        )}
      </div>
    </Dialog>
  )
}
