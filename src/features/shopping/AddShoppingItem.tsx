import { useRef, useState, type ReactElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { AddEntryDialog } from '@/components/common/AddEntryDialog'
import { SHOPPING_CATEGORIES } from '@/config/categories'
import { useShopping } from './use-shopping'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Select } from '@/components/ui/Select'
import { LoadingState, ErrorState } from '@/components/feedback/States'
import { normalizeProduct } from './market-calculation'
import { marketUnits, type Product } from './market-schema'

const options = SHOPPING_CATEGORIES.map((label) => ({ value: label, label }))

export function AddShoppingItem({ trigger }: { trigger: ReactElement }) {
  const { add } = useShopping()
  return (
    <AddEntryDialog
      trigger={trigger}
      title="Adicionar item de compra"
      description="Inclua um produto na lista compartilhada da casa."
      categoryLabel="Categoria"
      options={options}
      withAmount
      onAdd={add.mutateAsync}
    />
  )
}

const unitOptions = Object.entries(marketUnits).map(([value, label]) => ({
  value,
  label,
}))

export function MarketProductPicker({
  trigger,
  pantry,
  onAdd,
  onAdded,
}: {
  trigger: ReactElement
  pantry: Product[]
  onAdd: (
    product: Product,
  ) => Promise<{ id: string; category: string } | undefined>
  onAdded: (item: { id: string; category: string }) => void
}) {
  const added = useRef<{ id: string; category: string } | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [custom, setCustom] = useState(false)
  const [category, setCategory] = useState('Outros')
  const [unit, setUnit] = useState<Product['unit']>('un')
  const [busy, setBusy] = useState(false)
  const catalog = useQuery({
    queryKey: ['shopping-product-catalog', 'pt-BR'],
    enabled: open,
    staleTime: Infinity,
    queryFn: async () => {
      const { default: entries } =
        await import('./data/product-catalog.pt-BR.json')
      return entries.map((item) => ({
        id: item.id,
        product: {
          name: item.nome,
          unit: item.unidadePadrao as Product['unit'],
          category: item.categoria,
        },
        terms: [item.nome, ...item.sinonimos].map(normalizeProduct),
      }))
    },
  })
  const term = normalizeProduct(search)
  const categories = [
    ...new Set([
      'Outros',
      ...(catalog.data ?? []).map(({ product }) => product.category),
    ]),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const pantryResults = pantry
    .filter(({ name }) => normalizeProduct(name).includes(term))
    .slice(0, 8)
  const results = term
    ? (catalog.data ?? [])
        .flatMap((entry) => {
          const rank = entry.terms.some((text) => text === term)
            ? 0
            : entry.terms.some((text) => text.startsWith(term))
              ? 1
              : entry.terms.some((text) => text.includes(term))
                ? 2
                : -1
          return rank >= 0 ? [{ ...entry, rank }] : []
        })
        .sort((a, b) => a.rank - b.rank)
        .filter(
          ({ product }) =>
            !pantryResults.some(
              (item) =>
                normalizeProduct(item.name) ===
                  normalizeProduct(product.name) && item.unit === product.unit,
            ),
        )
        .slice(0, 16)
    : []

  async function add(product: Product) {
    if (busy) return
    setBusy(true)
    try {
      added.current = await onAdd(product)
      setOpen(false)
    } catch {
      // The mutation keeps the picker open and reports the error in the app.
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      trigger={trigger}
      title="Adicionar item"
      open={open}
      onCloseAutoFocus={(event) => {
        const item = added.current
        if (!item) return
        added.current = undefined
        event.preventDefault()
        onAdded(item)
      }}
      onOpenChange={(next) => {
        if (busy) return
        if (next) {
          setSearch('')
          setCustom(false)
          setCategory('Outros')
          setUnit('un')
        }
        setOpen(next)
      }}
    >
      <div className="entry-form mt-4">
        <label>
          {custom ? 'Nome do produto' : 'Buscar produto'}
          <input
            type={custom ? 'text' : 'search'}
            value={search}
            maxLength={100}
            placeholder="Arroz, feijão, detergente"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {custom ? (
          <>
            <label>
              Categoria
              <Select
                value={category}
                options={categories.map((name) => ({
                  value: name,
                  label: name,
                }))}
                onValueChange={setCategory}
              />
            </label>
            <label>
              Unidade
              <Select
                value={unit}
                options={unitOptions}
                onValueChange={(value) => {
                  if (Object.hasOwn(marketUnits, value))
                    setUnit(value as Product['unit'])
                }}
              />
            </label>
            <div className="form-actions">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setCustom(false)}
              >
                Voltar
              </Button>
              <Button
                disabled={busy || !term}
                onClick={() =>
                  void add({ name: search.trim(), category, unit })
                }
              >
                Adicionar
              </Button>
            </div>
          </>
        ) : (
          <>
            {!!pantryResults.length && (
              <section>
                <h3 className="muted text-sm font-bold">Despensa</h3>
                <ul className="divided-list market-product-results">
                  {pantryResults.map((product) => (
                    <li key={product.name + ':' + product.unit}>
                      <button
                        type="button"
                        className="market-product-option"
                        disabled={busy}
                        onClick={() => void add(product)}
                      >
                        <span>{product.name}</span>
                        <Plus size={17} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {catalog.isPending ? (
              <LoadingState />
            ) : catalog.isError ? (
              <ErrorState onRetry={catalog.refetch} />
            ) : (
              term && (
                <section>
                  <h3 className="muted text-sm font-bold">Catálogo</h3>
                  {results.length ? (
                    <ul className="divided-list market-product-results">
                      {results.map(({ id, product }) => (
                        <li key={id}>
                          <button
                            type="button"
                            className="market-product-option"
                            disabled={busy}
                            onClick={() => void add(product)}
                          >
                            <span>
                              {product.name}
                              <small className="muted block">
                                {product.category} · {marketUnits[product.unit]}
                              </small>
                            </span>
                            <Plus size={17} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    !pantryResults.length && (
                      <p className="muted mt-2">Nenhum produto encontrado.</p>
                    )
                  )}
                </section>
              )
            )}
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setCustom(true)}
            >
              <Plus size={17} /> Criar item
            </Button>
          </>
        )}
      </div>
    </Dialog>
  )
}
