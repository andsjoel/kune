import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { type User } from 'firebase/auth'
import { expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import { AuthContext } from '@/features/auth/auth-context'
import { currentHouseDate, shiftDay } from '@/features/routines/scale'

it('mostra Minhas e Todas e busca o serviço sem etapas no formulário de rotina', async () => {
  const directory = {
    admin: true,
    house: { name: 'Maceio', zip: '', address: '', district: '', started: '' },
    groups: [],
    members: [{ id: 'bia', name: 'Bia', avatar: '', status: 'pending' }],
    routines: [],
    services: [
      { id: 'louca', name: 'Lavar louça', areaId: 'cozinha', weight: '1' },
      { id: 'lixo', name: 'Retirar lixo', areaId: 'cozinha', weight: '1' },
    ],
    areas: [
      {
        id: 'cozinha',
        name: 'Cozinha',
        type: 'kitchen',
        access: 'shared',
        responsibleIds: ['bia'],
      },
    ],
  }
  const occurrence = {
    id: 't1',
    serviceId: 'louca',
    areaId: 'cozinha',
    name: 'Lavar louça depois do jantar',
    date: currentHouseDate(),
    timeMode: 'deadline',
    time: '21:00',
    weight: 1,
    assignee: 'tester',
    groupId: '',
    eligibility: ['tester'],
    volunteer: false,
    done: false,
  }
  const request = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (_url, init) => {
      const { action } = JSON.parse(String(init?.body))
      if (action === 'complete-occurrence') occurrence.done = true
      return Response.json(
        action === 'list-occurrences'
          ? {
              tasks: [
                occurrence,
                {
                  ...occurrence,
                  id: 'past',
                  name: 'Tarefa antiga concluída',
                  date: shiftDay(occurrence.date, -1),
                  done: true,
                },
                {
                  ...occurrence,
                  id: 'late',
                  name: 'Tarefa atrasada',
                  date: shiftDay(occurrence.date, -1),
                },
              ],
              confirmed: false,
            }
          : directory,
      )
    })
  const actor = { uid: 'tester', getIdToken: async () => 'teste' } as User
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/routines'],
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
    const filters = within(
      await screen.findByRole('navigation', { name: 'Exibição das tarefas' }),
    )
    expect(router.state.location.pathname).toBe('/tasks')
    expect(
      filters.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['Minhas', 'Todas'])
    expect(filters.getByRole('button', { name: 'Minhas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const cards = within(
      screen.getByRole('navigation', { name: 'Planejamento de tarefas' }),
    )
    expect(cards.getAllByRole('link')).toHaveLength(2)
    expect(
      filters.getByRole('combobox', { name: 'Filtrar por morador' }),
    ).toBeVisible()
    expect(screen.getByRole('heading', { name: /Hoje/ })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Atrasadas' })).toBeVisible()
    expect(
      screen.getByRole('heading', { name: 'Próximos 7 dias' }),
    ).toBeVisible()
    expect(screen.getByText('Histórico')).toBeVisible()
    expect(
      screen.getByRole('button', { name: /Tarefa atrasada/ }),
    ).toBeVisible()
    expect(
      screen.getByText('Histórico').closest('details'),
    ).not.toHaveAttribute('open')
    expect(screen.queryByRole('button', { name: 'Concluir tarefa' })).toBeNull()
    await person.click(
      screen.getByRole('button', { name: /Lavar louça depois do jantar/ }),
    )
    const details = within(
      await screen.findByRole('dialog', { name: occurrence.name }),
    )
    expect(details.getByText('Até 21:00')).toBeVisible()
    await person.click(details.getByRole('button', { name: 'Concluir tarefa' }))
    expect(
      await screen.findByRole('button', {
        name: new RegExp(`${occurrence.name}.*Concluída`),
      }),
    ).toBeVisible()
    await person.click(cards.getByRole('link', { name: 'Rotinas' }))
    await person.click(
      await screen.findByRole('button', { name: 'Adicionar rotina' }),
    )
    const editor = within(
      await screen.findByRole('dialog', { name: 'Adicionar rotina' }),
    )
    await person.click(editor.getByRole('radio', { name: 'Recorrente' }))
    await person.click(editor.getByRole('button', { name: 'Continuar' }))
    expect(editor.getByLabelText('Ambiente')).toBeVisible()
    expect(editor.getByRole('button', { name: 'Continuar' })).toBeDisabled()
    expect(editor.queryByText('Responsabilidade')).toBeNull()
    await person.click(editor.getByLabelText('Serviço'))
    const search = within(
      await screen.findByRole('dialog', { name: 'Selecionar serviço' }),
    )
    await person.type(
      search.getByRole('searchbox', { name: 'Buscar serviço' }),
      'louca',
    )
    expect(search.queryByText('Retirar lixo')).toBeNull()
    await person.click(search.getByRole('button', { name: 'Lavar louça' }))
    expect(editor.getByLabelText('Serviço')).toHaveTextContent('Lavar louça')
    await person.type(editor.getByLabelText('Nome'), 'Louça da cozinha')
    await person.click(editor.getByLabelText('Ambiente'))
    await person.click(await screen.findByRole('option', { name: 'Cozinha' }))
    await person.click(editor.getByRole('button', { name: 'Continuar' }))
    expect(editor.getByLabelText('Início da rotina')).toBeVisible()
    expect(editor.getByRole('button', { name: 'Continuar' })).toBeDisabled()
    await person.click(editor.getByRole('checkbox', { name: 'SEG' }))
    await person.click(editor.getByRole('button', { name: 'Continuar' }))
    expect(editor.getByLabelText('Responsável')).toBeVisible()
    await person.click(editor.getByLabelText('Responsável'))
    await person.click(
      await screen.findByRole('option', { name: 'Responsável fixo' }),
    )
    await person.click(editor.getByLabelText('Pessoa responsável'))
    expect(await screen.findByRole('option', { name: 'Bia' })).toBeVisible()
  } finally {
    request.mockRestore()
  }
})
