import { useEffect, useState } from 'react'
import { History, Plus, ShoppingBasket, Trash2 } from 'lucide-react'
import { Tabs } from 'radix-ui'
import { PageHeader } from '@/components/common/PageHeader'
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/States'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Select } from '@/components/ui/Select'
import { useSetup } from '@/features/onboarding/use-setup'
import { formatMoney } from '@/lib/format'
import { HOUSE } from '@/config/house'
import { MarketProductPicker } from './AddShoppingItem'
import { MarketTrip, formatMarketQuantity } from './MarketTrip'
import {
  MarketCategoryFilter,
  MarketGroups,
  useMarketCategories,
} from './MarketGroups'
import { ShoppingPage } from './ShoppingPage'
import { marketTotal, normalizeProduct } from './market-calculation'
import {
  marketUnits,
  stockLabels,
  type ShoppingCommand,
  type ShoppingState,
} from './market-schema'
import { useMarket, useMarketHistory } from './use-market'

const receiptDate = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: HOUSE.timezone,
})
const pantryOptions = (['available', 'low', 'empty'] as const).map((value) => ({
  value,
  label: stockLabels[value],
}))

function PurchaseHistory() {
  const [open, setOpen] = useState(false)
  const history = useMarketHistory(open)
  return (
    <Dialog
      title="Histórico de compras"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="outline">
          <History size={17} /> Histórico
        </Button>
      }
    >
      <div className="mt-4">
        {history.isPending ? (
          <LoadingState />
        ) : history.isError ? (
          <ErrorState onRetry={history.refetch} />
        ) : history.data.length ? (
          <ul className="divided-list">
            {history.data.map((receipt) => (
              <li className="market-receipt" key={receipt.id}>
                <details>
                  <summary>
                    <span>
                      {receiptDate.format(new Date(receipt.completedAt))}
                    </span>
                    <strong>{formatMoney(marketTotal(receipt.items))}</strong>
                  </summary>
                  <ul className="divided-list mt-2">
                    {receipt.items.map((item) => (
                      <li key={item.id}>
                        <span>
                          {item.name}{' '}
                          <small className="muted">
                            {formatMarketQuantity(item.quantity)}{' '}
                            {marketUnits[item.unit]}
                          </small>
                        </span>
                        <strong>
                          {item.price === null
                            ? 'Sem preço'
                            : formatMoney(marketTotal([item]))}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Nenhuma compra finalizada" />
        )}
      </div>
    </Dialog>
  )
}

function Pantry({
  items,
  change,
}: {
  items: ShoppingState['pantry']
  change: (command: ShoppingCommand) => void
}) {
  const [search, setSearch] = useState('')
  const filter = useMarketCategories(items)
  const matching = items.filter((item) =>
    normalizeProduct(item.name).includes(normalizeProduct(search)),
  )
  return (
    <>
      <div className="market-actions">
        <input
          type="search"
          placeholder="Buscar na despensa"
          aria-label="Buscar na despensa"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <PurchaseHistory />
      </div>
      <MarketCategoryFilter {...filter} />
      {matching.some(
        (item) => !filter.category || item.category === filter.category,
      ) ? (
        <MarketGroups
          items={matching}
          category={filter.category}
          rowClassName="market-list-row"
          render={(item) => (
            <>
              <div className="min-w-0 wrap-anywhere">
                <strong>{item.name}</strong>
                <small className="muted block">
                  Comprado: {formatMarketQuantity(item.quantity)}{' '}
                  {marketUnits[item.unit]}
                </small>
              </div>
              <Select
                aria-label={`Estoque de ${item.name}`}
                options={pantryOptions}
                value={item.status}
                onValueChange={(status) => {
                  if (
                    status === 'available' ||
                    status === 'low' ||
                    status === 'empty'
                  )
                    change({ type: 'stock', id: item.id, status })
                }}
              />
            </>
          )}
        />
      ) : (
        <EmptyState
          title={search.trim() ? 'Nenhum produto encontrado' : 'Despensa vazia'}
          description={
            search.trim()
              ? undefined
              : 'Os produtos aparecem aqui depois de finalizar uma compra.'
          }
        />
      )}
    </>
  )
}

function SharedMarket() {
  const { query, change, live, busy, user } = useMarket()
  const [tab, setTab] = useState('list')
  const [starting, setStarting] = useState(false)
  const [reveal, setReveal] = useState<string>()
  const state = query.data
  const listFilter = useMarketCategories(state?.list ?? [])
  const trip = state?.trip
  const marketFilter = useMarketCategories(
    trip ? [...(state?.list ?? []), ...trip.items] : [],
  )
  useEffect(() => {
    if (!reveal) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(reveal)
      target?.focus({ preventScroll: true })
      target?.scrollIntoView?.({ block: 'center' })
      setReveal(undefined)
    })
    return () => cancelAnimationFrame(frame)
  }, [reveal])
  const update = (command: ShoppingCommand) =>
    void change.mutateAsync(command).catch(() => undefined)
  const addTrigger = (
    <Button variant="outline">
      <Plus size={18} /> Adicionar item
    </Button>
  )
  const marketButton = (
    <Button
      disabled={starting}
      onClick={async () => {
        if (trip) {
          setTab('market')
          return
        }
        setStarting(true)
        try {
          await change.mutateAsync({ type: 'start', id: crypto.randomUUID() })
          setTab('market')
        } catch {
          // The mutation reports the error in the app.
        } finally {
          setStarting(false)
        }
      }}
    >
      <ShoppingBasket size={18} />{' '}
      {trip ? 'Entrar na compra' : 'Iniciar compra'}
    </Button>
  )
  return (
    <>
      <PageHeader title="Compras" />
      {!user ? (
        <p className="muted">
          Entre na sua conta para acessar as compras da casa.
        </p>
      ) : !state ? (
        query.isError ? (
          <ErrorState onRetry={query.refetch} />
        ) : (
          <LoadingState />
        )
      ) : (
        <Tabs.Root value={tab} onValueChange={setTab} className="market-page">
          <Tabs.List
            className="setup-segments finance-tabs"
            aria-label="Compras"
          >
            <Tabs.Trigger value="list">Lista</Tabs.Trigger>
            <Tabs.Trigger value="market">Mercado</Tabs.Trigger>
            <Tabs.Trigger value="pantry">Despensa</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="list" className="market-panel">
            <div className="market-actions">
              <MarketProductPicker
                pantry={state.pantry}
                trigger={addTrigger}
                onAdd={async (product) => {
                  const updated = await change.mutateAsync({
                    type: 'add-list',
                    product,
                  })
                  return updated.list.find(
                    (item) =>
                      item.unit === product.unit &&
                      normalizeProduct(item.name) ===
                        normalizeProduct(product.name),
                  )
                }}
                onAdded={(item) => {
                  if (
                    listFilter.category &&
                    listFilter.category !== item.category
                  )
                    listFilter.setSelected(item.category)
                  setReveal(`market-list-${item.id}`)
                }}
              />
              {marketButton}
            </div>
            <MarketCategoryFilter {...listFilter} />
            {state.list.length ? (
              <MarketGroups
                items={state.list}
                category={listFilter.category}
                rowClassName="market-list-row"
                focusableRows
                render={(item) => (
                  <>
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <strong>{item.name}</strong>
                      <small className="muted block">
                        {trip?.items.some(
                          ({ sourceId }) => sourceId === item.id,
                        )
                          ? 'No carrinho'
                          : stockLabels[item.reason]}
                      </small>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${item.name} da lista`}
                      onClick={() =>
                        update({ type: 'remove-list', id: item.id })
                      }
                    >
                      <Trash2 size={17} />
                    </Button>
                  </>
                )}
              />
            ) : (
              <EmptyState
                title="Lista vazia"
                description="Adicione o que precisa comprar ou inicie uma compra."
              />
            )}
          </Tabs.Content>
          <Tabs.Content value="market" className="market-panel">
            {trip ? (
              <MarketTrip
                key={trip.id}
                state={{ ...state, trip }}
                live={live}
                busy={busy}
                filter={marketFilter}
                change={change.mutateAsync}
                add={
                  <MarketProductPicker
                    pantry={state.pantry}
                    trigger={addTrigger}
                    onAdd={async (product) => {
                      const id = crypto.randomUUID()
                      const updated = await change.mutateAsync({
                        type: 'add-picked',
                        tripId: trip.id,
                        id,
                        product,
                      })
                      return updated.trip?.items.find((item) => item.id === id)
                    }}
                    onAdded={(item) => {
                      if (
                        marketFilter.category &&
                        marketFilter.category !== item.category
                      )
                        marketFilter.setSelected(item.category)
                      setReveal(`market-price-${item.id}`)
                    }}
                  />
                }
              />
            ) : (
              <>
                {marketButton}
                <EmptyState
                  title="Nenhuma compra em andamento"
                  description="Inicie uma compra para usar o carrinho compartilhado."
                />
              </>
            )}
          </Tabs.Content>
          <Tabs.Content value="pantry" className="market-panel">
            <Pantry items={state.pantry} change={update} />
          </Tabs.Content>
        </Tabs.Root>
      )}
    </>
  )
}

export function MarketPage() {
  const { query } = useSetup()
  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  return query.data.demo ? <ShoppingPage /> : <SharedMarket />
}
