import { chooseOption } from './choose-option'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from 'firebase/auth'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import type {
  SharedArea,
  SharedAreaWrite,
} from '@/features/areas/shared-area-schema'
import { AuthContext } from '@/features/auth/auth-context'

it('seleciona responsáveis pelo acesso e os mostra no cartão do ambiente', async () => {
  const members = [
    { id: 'ana', name: 'Ana', avatar: '', status: 'active' },
    { id: 'pedro', name: 'Pedro', avatar: '', status: 'pending' },
  ]
  const directory = {
    admin: true,
    house: { name: 'Maceio', zip: '', address: '', district: '', started: '' },
    groups: [],
    areas: [] as SharedArea[],
    members,
  }
  const save = vi.fn()
  const fetcher = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (_url, options) => {
      const request = JSON.parse(String(options?.body)) as SharedAreaWrite & {
        action: string
        id?: string
      }
      if (request.action === 'save-area') {
        save(request)
        directory.areas = [
          {
            id: 'suite-ana',
            name: request.name,
            type: request.type,
            access: request.access,
            responsibleIds:
              request.access === 'private'
                ? request.responsibleIds
                : members
                    .map(({ id }) => id)
                    .filter((id) => !request.excludedIds.includes(id)),
          },
        ]
        return Response.json({})
      }
      if (request.action === 'remove-area') {
        directory.areas = directory.areas.filter(({ id }) => id !== request.id)
        return Response.json({})
      }
      return Response.json(directory)
    })
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/house/areas'],
  })
  const person = userEvent.setup()
  const user = { uid: 'ana', getIdToken: async () => 'teste' } as User

  try {
    render(
      <AppProviders>
        <AuthContext.Provider value={{ user, loading: false, error: '' }}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </AppProviders>,
    )
    await person.click(
      await screen.findByRole('button', { name: 'Adicionar ambiente' }),
    )
    const add = within(
      await screen.findByRole('dialog', { name: 'Adicionar ambiente' }),
    )
    const type = add.getByRole('combobox', { name: 'Tipo de ambiente' })
    await person.click(type)
    await screen.findByRole('option', { name: 'Suíte' })
    expect(
      screen.queryByRole('option', { name: /lavabo|escada|corredor/i }),
    ).toBeNull()
    await person.click(screen.getByRole('option', { name: 'Su\u00edte' }))
    await person.type(
      add.getByRole('textbox', { name: 'Nome do ambiente' }),
      'Suíte da Ana',
    )
    const ana = add.getByRole('checkbox', { name: 'Ana' })
    const pedro = add.getByRole('checkbox', { name: 'Pedro' })
    expect(ana).toBeChecked()
    expect(pedro).toBeChecked()
    const access = add.getByRole('combobox', { name: 'Acesso' })
    await chooseOption(person, access, 'Privativo')
    expect(ana).not.toBeChecked()
    expect(pedro).not.toBeChecked()
    await person.click(add.getByText('Ana'))
    await person.click(add.getByRole('button', { name: 'Salvar' }))
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'suite',
        access: 'private',
        responsibleIds: ['ana'],
      }),
    )
    const card = await screen.findByRole('button', {
      name: 'Editar Suíte da Ana',
    })
    expect(
      screen.queryByRole('button', { name: 'Excluir Suíte da Ana' }),
    ).toBeNull()
    expect(within(card).getByRole('img', { name: 'Ana' })).toBeVisible()
    expect(within(card).queryByRole('img', { name: 'Pedro' })).toBeNull()
    await person.click(card)
    const edit = within(
      await screen.findByRole('dialog', { name: 'Editar ambiente' }),
    )
    expect(router.state.location.pathname).toBe('/house/areas')
    await chooseOption(
      person,
      edit.getByRole('combobox', { name: 'Acesso' }),
      'Coletivo',
    )
    const included = edit.getByRole('checkbox', { name: 'Pedro' })
    expect(included).toBeChecked()
    await person.click(edit.getByText('Pedro'))
    await person.click(edit.getByRole('button', { name: 'Salvar' }))
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({
        access: 'shared',
        responsibleIds: ['ana'],
        excludedIds: ['pedro'],
      }),
    )
    await person.click(card)
    const reopened = within(
      await screen.findByRole('dialog', { name: 'Editar ambiente' }),
    )
    await person.click(
      reopened.getByRole('button', { name: 'Excluir Suíte da Ana' }),
    )
    const remove = within(
      await screen.findByRole('dialog', { name: 'Excluir Suíte da Ana' }),
    )
    await person.click(remove.getByRole('button', { name: 'Cancelar' }))
    expect(
      await screen.findByRole('dialog', { name: 'Editar ambiente' }),
    ).toBeVisible()
    await person.click(
      reopened.getByRole('button', { name: 'Excluir Suíte da Ana' }),
    )
    await person.click(
      within(
        screen.getByRole('dialog', { name: 'Excluir Suíte da Ana' }),
      ).getByRole('button', {
        name: 'Excluir ambiente',
      }),
    )
    expect(await screen.findByText('Nenhum ambiente cadastrado.')).toBeVisible()
    expect(save).toHaveBeenCalledTimes(2)
  } finally {
    fetcher.mockRestore()
  }
})
