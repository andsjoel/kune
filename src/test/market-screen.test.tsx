import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from 'firebase/auth'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import { AuthContext } from '@/features/auth/auth-context'
import type {
  PurchaseReceipt,
  ShoppingCommand,
  ShoppingState,
} from '@/features/shopping/market-schema'

it('busca um produto por sinônimo e soma atualizações compartilhadas antes de finalizar', async () => {
  const state: ShoppingState = { revision: 0, list: [], pantry: [], trip: null }
  const receipts: PurchaseReceipt[] = []
  let stream: ReadableStreamDefaultController<Uint8Array> | undefined
  const now = new Date().toISOString()
  const request = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (_url, init) => {
      const { action, command } = JSON.parse(String(init?.body)) as {
        action: string
        command?: ShoppingCommand
      }
      if (action === 'read-shopping') return Response.json(state)
      if (action === 'shopping-history') return Response.json(receipts)
      if (action === 'watch-shopping') {
        return new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              stream = controller
            },
          }),
        )
      }
      if (!command) return Response.json({})
      if (command.type === 'add-list') {
        state.list.push({ ...command.product, id: 'arroz', reason: 'missing' })
      } else if (command.type === 'start') {
        state.trip = { id: command.id, startedAt: now, items: [] }
      } else if (command.type === 'add-picked' && state.trip) {
        state.trip.items.push({
          ...command.product,
          id: command.id,
          pickedBy: 'm0',
          quantity: 1000,
          price: null,
        })
      } else if (command.type === 'remove-picked' && state.trip) {
        state.trip.items = state.trip.items.filter(
          ({ id }) => id !== command.id,
        )
      } else if (command.type === 'pick' && state.trip) {
        const product = state.list.find((item) => item.id === command.sourceId)!
        state.trip.items.push({
          ...product,
          id: command.id,
          sourceId: product.id,
          pickedBy: 'm0',
          quantity: 1000,
          price: null,
        })
      } else if (command.type === 'price' && state.trip) {
        state.trip.items.find((item) => item.id === command.id)!.price =
          command.price
      } else if (command.type === 'finish' && state.trip) {
        const item = state.trip.items[0]
        state.pantry.push({
          id: 'arroz',
          name: item.name,
          category: item.category,
          unit: item.unit,
          quantity: item.quantity,
          status: 'available',
        })
        state.list = []
        receipts.push({ ...state.trip, completedAt: now, finalizedBy: 'm0' })
        state.trip = null
      }
      state.revision++
      return Response.json(state)
    })
  const actor = { uid: 'm0', getIdToken: async () => 'teste' } as User
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/shopping'],
  })
  const person = userEvent.setup()
  try {
    render(
      <AppProviders>
        <AuthContext.Provider
          value={{ user: actor, error: '', loading: false }}
        >
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </AppProviders>,
    )
    await person.click(
      await screen.findByRole('button', { name: 'Adicionar item' }),
    )
    const picker = within(
      screen.getByRole('dialog', { name: 'Adicionar item' }),
    )
    await person.type(
      picker.getByRole('searchbox', { name: 'Buscar produto' }),
      'arroz agulhinha',
    )
    await person.click(
      await picker.findByRole('button', { name: /^Arroz\s*Mercearia/ }),
    )
    await waitFor(() =>
      expect(screen.getByText('Arroz').closest('li')).toHaveFocus(),
    )
    await person.click(
      await screen.findByRole('button', { name: 'Iniciar compra' }),
    )
    await person.click(
      await screen.findByRole('button', { name: 'Adicionar item' }),
    )
    const marketPicker = within(
      screen.getByRole('dialog', { name: 'Adicionar item' }),
    )
    await person.type(
      marketPicker.getByRole('searchbox', { name: 'Buscar produto' }),
      'arroz agulhinha',
    )
    await person.click(
      await marketPicker.findByRole('button', { name: /^Arroz\s*Mercearia/ }),
    )
    const addedPrice = await screen.findByRole('textbox', {
      name: /Preço de Arroz/,
    })
    await waitFor(() => expect(addedPrice).toHaveFocus())
    await person.click(
      screen.getByRole('button', { name: 'Ajustar quantidade de Arroz' }),
    )
    await person.click(
      screen.getByRole('button', { name: 'Retirar Arroz do carrinho' }),
    )
    await person.click(
      await screen.findByRole('button', { name: /Arroz.*Marcar como pego/ }),
    )
    const price = await screen.findByRole('textbox', { name: /Preço de Arroz/ })
    await person.type(price, '650')
    expect(price).toHaveValue('6,50')
    expect(screen.getByText(/R\$\s*6,50/)).toBeVisible()
    await person.tab()
    expect(await screen.findByText(/R\$\s*6,50/)).toBeVisible()

    act(() => {
      state.trip!.items[0].quantity = 2000
      state.list.push({
        id: 'pano',
        name: 'Pano de chão',
        category: 'Limpeza',
        unit: 'un',
        reason: 'missing',
      })
      state.revision++
      stream!.enqueue(new TextEncoder().encode(JSON.stringify(state) + '\n'))
    })
    expect(await screen.findByText(/R\$\s*13,00/)).toBeVisible()
    const editItem = screen.getByRole('button', {
      name: 'Ajustar quantidade de Arroz',
    })
    expect(editItem).toHaveTextContent(/2 ×\s*Arroz/)
    await person.click(editItem)
    expect(screen.getByLabelText('Subtotal de Arroz')).toHaveTextContent(
      /R\$\s*13,00/,
    )
    await person.click(screen.getByRole('heading', { name: 'No carrinho' }))
    expect(editItem).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('heading', { name: 'Mercearia' })).toBeVisible()
    const filters = within(
      screen.getByRole('navigation', { name: 'Filtrar por categoria' }),
    )
    await person.click(filters.getByRole('button', { name: 'Limpeza' }))
    expect(screen.getByRole('button', { name: /Pano de chão/ })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Arroz' })).toBeNull()
    expect(screen.getByText(/R\$\s*13,00/)).toBeVisible()
    await person.click(filters.getByRole('button', { name: 'Todos' }))
    await person.click(screen.getByRole('button', { name: 'Finalizar' }))
    await person.click(screen.getByRole('button', { name: 'Confirmar compra' }))
    await screen.findByText('Nenhuma compra em andamento')
    await person.click(screen.getByRole('tab', { name: 'Despensa' }))
    expect(screen.getByText('Arroz')).toBeVisible()
    expect(screen.getByText('Comprado: 2 un.')).toBeVisible()
    await person.click(screen.getByRole('button', { name: 'Histórico' }))
    const history = within(
      screen.getByRole('dialog', { name: 'Histórico de compras' }),
    )
    expect(
      await history.findByText(/R\$\s*13,00/, { selector: 'summary strong' }),
    ).toBeVisible()
  } finally {
    request.mockRestore()
  }
})
