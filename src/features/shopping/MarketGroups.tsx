import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'

type Categorized = { category: string }

export function useMarketCategories(items: Categorized[]) {
  const [selected, setSelected] = useState('')
  const categories = [...new Set(items.map(({ category }) => category))].sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  )
  const category = categories.includes(selected) ? selected : ''
  return { categories, category, setSelected }
}

export function MarketCategoryFilter({
  categories,
  category,
  setSelected,
}: ReturnType<typeof useMarketCategories>) {
  if (!categories.length) return null
  return (
    <nav className="market-category-filter" aria-label="Filtrar por categoria">
      {['', ...categories].map((option) => (
        <Button
          key={option}
          variant={option === category ? 'primary' : 'outline'}
          aria-pressed={option === category}
          onClick={() => setSelected(option)}
        >
          {option || 'Todos'}
        </Button>
      ))}
    </nav>
  )
}

export function MarketGroups<
  T extends Categorized & { id: string; name: string },
>({
  items,
  category,
  render,
  rowClassName,
  nested = false,
  focusableRows = false,
}: {
  items: T[]
  category: string
  render: (item: T) => ReactNode
  rowClassName?: string
  nested?: boolean
  focusableRows?: boolean
}) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    if (category && item.category !== category) continue
    const group = groups.get(item.category)
    if (group) group.push(item)
    else groups.set(item.category, [item])
  }
  const Heading = nested ? 'h3' : 'h2'
  return (
    <div className="market-groups">
      {[...groups.entries()]
        .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
        .map(([name, group]) => (
          <section key={name}>
            {!category && <Heading className="agenda-heading">{name}</Heading>}
            <ul className="card market-list">
              {group
                .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                .map((item) => (
                  <li
                    key={item.id}
                    className={rowClassName}
                    id={focusableRows ? `market-list-${item.id}` : undefined}
                    tabIndex={focusableRows ? -1 : undefined}
                  >
                    {render(item)}
                  </li>
                ))}
            </ul>
          </section>
        ))}
    </div>
  )
}
