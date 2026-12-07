import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Check,
  ChevronDown,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/feedback/States'
import { formatMoney } from '@/lib/format'
import { digitsOnly } from '@/lib/brazilian-formats'
import { marketTotal } from './market-calculation'
import {
  MarketCategoryFilter,
  MarketGroups,
  useMarketCategories,
} from './MarketGroups'
import {
  marketUnits,
  type ShoppingCommand,
  type ShoppingState,
  type TripItem,
} from './market-schema'

export const formatMarketQuantity = (value: number) =>
  new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 3,
  }).format(value / 1000)

function MarketNumber({
  label,
  id,
  value,
  decimals,
  onCommit,
  onPreview,
  placeholder,
  centsMask = false,
}: {
  label: string
  id?: string
  value: number | null
  decimals: number
  onCommit: (value: number | null, before: number | null) => void
  onPreview?: (value: number | null | undefined) => void
  placeholder?: string
  centsMask?: boolean
}) {
  const [edit, setEdit] = useState<{ text: string; before: number | null }>()
  const scale = 10 ** decimals
  const parse = (text: string) =>
    /\d/.test(text) ? Math.round(Number(text.replace(',', '.')) * scale) : null
  const display =
    value === null
      ? ''
      : (value / scale).toLocaleString('pt-BR', {
          useGrouping: false,
          maximumFractionDigits: decimals,
          minimumFractionDigits: placeholder ? decimals : 0,
        })
  return (
    <input
      aria-label={label}
      id={id}
      inputMode={decimals && !centsMask ? 'decimal' : 'numeric'}
      placeholder={placeholder}
      value={edit?.text ?? display}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const text = event.target.value
        if (centsMask) {
          const digits = digitsOnly(text)
          if (Number(digits) > 9_999_999) return
          const cleared =
            !digits || ((edit?.text ?? display) === '0,00' && text.length < 4)
          const cents = cleared ? null : Number(digits)
          setEdit((current) => ({
            text:
              cents === null ? '' : (cents / 100).toFixed(2).replace('.', ','),
            before: current ? current.before : value,
          }))
          onPreview?.(cents)
          return
        }
        const decimal = decimals ? `(?:[,.]\\d{0,${decimals}})?` : ''
        if (new RegExp(`^\\d{0,7}${decimal}$`).test(text)) {
          setEdit((current) => ({
            text,
            before: current ? current.before : value,
          }))
          onPreview?.(parse(text))
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      onBlur={() => {
        if (!edit) return
        setEdit(undefined)
        onPreview?.(undefined)
        onCommit(parse(edit.text), edit.before)
      }}
    />
  )
}

function PickedItem({
  item,
  tripId,
  change,
  visibleItem,
  preview,
}: {
  item: TripItem
  tripId: string
  change: (command: ShoppingCommand) => void
  visibleItem: TripItem
  preview: (
    patch: Partial<Pick<TripItem, 'price' | 'quantity'>> | undefined,
  ) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  useEffect(() => {
    if (!expanded) return
    function closeOutside(event: MouseEvent) {
      if (
        !(event.target instanceof Node) ||
        row.current?.contains(event.target)
      )
        return
      const focused = document.activeElement
      if (focused instanceof HTMLElement && row.current?.contains(focused))
        focused.blur()
      setExpanded(false)
    }
    document.addEventListener('click', closeOutside)
    return () => document.removeEventListener('click', closeOutside)
  }, [expanded])
  const { name, id, price, quantity, unit } = item
  const step = unit === 'un' ? 1000 : 250
  const precision = unit === 'un' ? 0 : 3
  return (
    <motion.div
      ref={row}
      className="market-picked-item"
      layout={reduceMotion ? false : 'size'}
      transition={{ layout: { duration: 0.18, ease: 'easeOut' } }}
    >
      <div className="market-item-summary" data-expanded={expanded}>
        <Button
          variant="ghost"
          size={expanded ? 'icon' : 'default'}
          className="market-item-toggle"
          aria-label={
            expanded ? `Recolher ${name}` : `Ajustar quantidade de ${name}`
          }
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <span className="market-item-chevron" aria-hidden="true">
            <ChevronDown size={16} />
          </span>
          {!expanded && (
            <>
              <span className="market-item-count">
                {formatMarketQuantity(visibleItem.quantity)}
                {unit !== 'un' && ` ${marketUnits[unit]}`} ×
              </span>
              <span className="market-item-name">{name}</span>
            </>
          )}
        </Button>
        {!expanded && (
          <label className="market-price">
            <span className="muted" aria-hidden="true">
              R$
            </span>
            <MarketNumber
              label={`Preço de ${name} por ${marketUnits[unit]}`}
              id={`market-price-${id}`}
              value={price}
              decimals={2}
              centsMask
              placeholder="0,00"
              onPreview={(next) =>
                preview(next === undefined ? undefined : { price: next })
              }
              onCommit={(next, previous) => {
                if (next !== previous)
                  change({ type: 'price', tripId, id, price: next })
              }}
            />
          </label>
        )}
        {expanded && (
          <>
            <div
              className="market-quantity"
              role="group"
              aria-label={`Quantidade de ${name} em ${marketUnits[unit]}`}
            >
              <Button
                variant="outline"
                size="icon"
                aria-label={`Diminuir quantidade de ${name}`}
                disabled={quantity <= (unit === 'un' ? 1000 : 1)}
                onClick={() =>
                  change({ type: 'quantity', tripId, id, delta: -step })
                }
              >
                <Minus size={16} />
              </Button>
              <MarketNumber
                label={`Quantidade de ${name}`}
                value={unit === 'un' ? quantity / 1000 : quantity}
                decimals={precision}
                onPreview={(next) => {
                  const scaled = (next ?? 0) * (unit === 'un' ? 1000 : 1)
                  preview(
                    scaled > 0 && scaled <= 1_000_000
                      ? { quantity: scaled }
                      : undefined,
                  )
                }}
                onCommit={(next, previous) => {
                  const factor = unit === 'un' ? 1000 : 1
                  if (next === null || next < 1 || next * factor > 1_000_000) {
                    toast.error(
                      'Informe uma quantidade de até 1.000, maior que zero.',
                    )
                    return
                  }
                  const delta = (next - (previous ?? 0)) * factor
                  if (delta) change({ type: 'quantity', tripId, id, delta })
                }}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={`Aumentar quantidade de ${name}`}
                disabled={quantity >= 1_000_000}
                onClick={() =>
                  change({ type: 'quantity', tripId, id, delta: step })
                }
              >
                <Plus size={16} />
              </Button>
            </div>
            <strong
              className="market-item-subtotal"
              aria-label={`Subtotal de ${name}`}
            >
              {visibleItem.price === null
                ? '—'
                : formatMoney(marketTotal([visibleItem]))}
            </strong>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Retirar ${name} do carrinho`}
              onClick={() => change({ type: 'remove-picked', tripId, id })}
            >
              <Trash2 size={16} aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </motion.div>
  )
}

export function MarketTrip({
  state,
  live,
  add,
  change,
  busy,
  filter,
}: {
  state: ShoppingState & { trip: NonNullable<ShoppingState['trip']> }
  live: boolean
  busy: boolean
  filter: ReturnType<typeof useMarketCategories>
  add: ReactNode
  change: (command: ShoppingCommand) => Promise<unknown>
}) {
  const [confirm, setConfirm] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [preview, setPreview] = useState<{
    id: string
    patch: Partial<Pick<TripItem, 'price' | 'quantity'>>
  }>()
  const { trip, list } = state
  const picked = new Set(trip.items.map(({ sourceId }) => sourceId))
  const remaining = list.filter(({ id }) => !picked.has(id))
  const inCategory = (item: { category: string }) =>
    !filter.category || item.category === filter.category
  const visibleItems = trip.items.map((item) =>
    preview?.id === item.id ? { ...item, ...preview.patch } : item,
  )
  const noPrice = visibleItems.filter(({ price }) => price === null).length
  const total = marketTotal(visibleItems)
  const update = (command: ShoppingCommand) =>
    void change(command).catch(() => undefined)
  return (
    <div className="market-trip">
      <div className="market-actions">
        {add}
        {!live && (
          <small className="muted" role="status">
            Reconectando…
          </small>
        )}
      </div>
      <MarketCategoryFilter {...filter} />
      {remaining.some(inCategory) && (
        <section>
          <h2 className="section-title mb-2">Falta pegar</h2>
          <MarketGroups
            items={remaining}
            category={filter.category}
            nested
            render={(item) => (
              <button
                type="button"
                className="market-product-option"
                onClick={() =>
                  update({
                    type: 'pick',
                    tripId: trip.id,
                    id: crypto.randomUUID(),
                    sourceId: item.id,
                  })
                }
              >
                <span>
                  <strong>{item.name}</strong>
                </span>
                <Check size={18} aria-hidden="true" />
                <span className="sr-only">Marcar como pego</span>
              </button>
            )}
          />
        </section>
      )}
      {trip.items.some(inCategory) ? (
        <section>
          <h2 className="section-title mb-2">No carrinho</h2>
          <MarketGroups
            items={trip.items}
            category={filter.category}
            nested
            render={(item) => (
              <PickedItem
                item={item}
                visibleItem={
                  preview?.id === item.id ? { ...item, ...preview.patch } : item
                }
                preview={(patch) =>
                  setPreview(patch ? { id: item.id, patch } : undefined)
                }
                tripId={trip.id}
                change={update}
              />
            )}
          />
        </section>
      ) : (
        !trip.items.length && (
          <EmptyState
            title="Carrinho vazio"
            description="Marque um item da lista ou adicione o que você pegou."
          />
        )
      )}
      <div className="card market-total">
        <div className="min-w-0">
          <p className="muted text-sm">
            {noPrice ? 'Subtotal informado' : 'Total'}
          </p>
          <strong className="market-total-value">{formatMoney(total)}</strong>
          {!!noPrice && (
            <p className="muted text-xs">
              {noPrice} {noPrice === 1 ? 'item sem preço' : 'itens sem preço'}
            </p>
          )}
        </div>
        <Dialog
          title="Finalizar compra"
          description="Os itens pegos vão para a despensa. O que faltou continua na lista."
          open={confirm}
          onOpenChange={(open) => {
            if (!finishing) setConfirm(open)
          }}
          trigger={
            <Button disabled={!trip.items.length}>
              <ShoppingBasket size={18} /> Finalizar
            </Button>
          }
        >
          <p className="font-bold">
            {trip.items.length} itens · {formatMoney(total)}
          </p>
          {!!noPrice && (
            <p className="muted mt-2">
              Há {noPrice}{' '}
              {noPrice === 1
                ? 'item sem preço informado'
                : 'itens sem preço informado'}
              .
            </p>
          )}
          <div className="form-actions">
            <Button
              variant="outline"
              disabled={finishing}
              onClick={() => setConfirm(false)}
            >
              Voltar
            </Button>
            <Button
              disabled={finishing || busy || !trip.items.length}
              onClick={async () => {
                setFinishing(true)
                try {
                  await change({ type: 'finish', tripId: trip.id })
                  setConfirm(false)
                } catch {
                  // The mutation reports the error and leaves confirmation open.
                } finally {
                  setFinishing(false)
                }
              }}
            >
              {finishing ? 'Finalizando…' : 'Confirmar compra'}
            </Button>
          </div>
        </Dialog>
      </div>
      {!trip.items.length && (
        <Button
          variant="ghost"
          onClick={() => update({ type: 'cancel', tripId: trip.id })}
        >
          Cancelar compra
        </Button>
      )}
    </div>
  )
}
