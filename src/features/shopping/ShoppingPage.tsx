import { Check, Plus, ShoppingBasket } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { SHOPPING_CATEGORIES } from '@/config/categories'
import type { ShoppingItem } from '@/types/domain'
import { AddShoppingItem } from './AddShoppingItem'
import { useShopping } from './use-shopping'

function ShoppingGroup({
  items,
  purchased,
  busy,
  onToggle,
}: {
  items: ShoppingItem[]
  purchased: boolean
  busy: boolean
  onToggle: (id: string) => void
}) {
  return (
    <section className="card">
      <SectionHeader
        title={purchased ? 'Comprados' : 'Pendentes'}
        icon={ShoppingBasket}
        tone="yellow"
      />
      {items.length === 0 && (
        <EmptyState
          title={purchased ? 'Nenhum item comprado' : 'Lista em dia'}
          description={
            purchased
              ? 'Os itens marcados vão aparecer aqui.'
              : 'Adicione itens conforme a casa precisar.'
          }
        />
      )}
      {SHOPPING_CATEGORIES.map((category) => {
        const group = items.filter((item) => item.category === category)
        return (
          group.length > 0 && (
            <div key={category} className="shopping-group">
              <h3 className="eyebrow muted">{category}</h3>
              <ul className="task-list">
                {group.map((item) => (
                  <li key={item.id} className="task-row" data-done={purchased}>
                    <Button
                      className="task-check"
                      variant="outline"
                      size="icon"
                      disabled={busy}
                      aria-pressed={purchased}
                      aria-label={'Compra de ' + item.title}
                      onClick={() => onToggle(item.id)}
                    >
                      <Check size={17} />
                    </Button>
                    <div className="grow">
                      <p className="card-title">{item.title}</p>
                      {item.amount && (
                        <p className="muted text-xs">{item.amount}</p>
                      )}
                    </div>
                    {item.priority && !purchased && (
                      <span className="badge" data-tone="yellow">
                        Prioridade
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        )
      })}
    </section>
  )
}

export function ShoppingPage() {
  const { query, pending, purchased, toggle } = useShopping()
  return (
    <>
      <PageHeader
        title="Compras"
        description="Uma lista compartilhada para o que está faltando na casa."
      >
        <AddShoppingItem
          trigger={
            <Button>
              <Plus size={19} />
              Adicionar item
            </Button>
          }
        />
      </PageHeader>
      {query.isPending ? (
        <div className="card">
          <LoadingState />
        </div>
      ) : query.isError ? (
        <div className="card">
          <ErrorState onRetry={query.refetch} />
        </div>
      ) : (
        <div className="two-columns">
          <ShoppingGroup
            items={pending}
            purchased={false}
            onToggle={toggle.mutate}
            busy={toggle.isPending}
          />
          <ShoppingGroup
            items={purchased}
            purchased
            onToggle={toggle.mutate}
            busy={toggle.isPending}
          />
        </div>
      )}
    </>
  )
}
