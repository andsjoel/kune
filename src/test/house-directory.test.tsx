import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import type { User } from 'firebase/auth'
import { expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import { AuthContext } from '@/features/auth/auth-context'
import { setupRepositoryFor } from '@/features/onboarding/setup-repository'

it('abre a casa, mostra núcleos e restringe os dados de convite à ficha', async () => {
  const directory = {
    admin: true,
    house: {
      name: 'Maceio',
      zip: '70000000',
      address: 'Rua das Flores, 10',
      district: 'Centro',
      started: '',
    },
    groups: [{ id: 'group-1', name: 'Núcleo 1', members: ['member-1'] }],
    members: [
      {
        id: 'member-1',
        name: 'Ana',
        avatar: '',
        phone: '61999999999',
        code: '013870',
        status: 'pending',
      },
    ],
  }
  const saveHouse = vi.fn()
  const fetcher = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, options) => {
      if (input !== '/api/house-members') throw Error('Endereço inesperado')
      expect(options?.headers).toHaveProperty('Authorization', 'Bearer teste')
      const request = JSON.parse(String(options?.body)) as {
        action: string
        zip?: string
        id?: string
      }
      if (request.action === 'remove-group') {
        directory.groups = directory.groups.filter(
          ({ id }) => id !== request.id,
        )
        return Response.json({})
      }
      if (request.action === 'house') {
        saveHouse(request.zip)
        directory.house.zip = request.zip ?? ''
        return Response.json({})
      }
      return Response.json(directory)
    })
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/house'],
  })
  const person = userEvent.setup()
  const user = { uid: 'member-1', getIdToken: async () => 'teste' } as User
  const avatar = 'https://example.com/avatar.png'
  await setupRepositoryFor(user.uid).update((state) => {
    state.profile.personal = {
      name: 'Ana',
      avatar,
      preferred: '',
      birthDate: '',
      bio: '',
      occupation: '',
      modes: [],
    }
  })
  const complete = vi
    .spyOn(HTMLImageElement.prototype, 'complete', 'get')
    .mockReturnValue(true)
  const width = vi
    .spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get')
    .mockReturnValue(48)
  try {
    render(
      <AppProviders>
        <AuthContext.Provider value={{ user, loading: false, error: '' }}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </AppProviders>,
    )
    const main = within(await screen.findByRole('main'))
    const addressLines = await main.findAllByText(
      /^(CEP 70000-000|Rua das Flores, 10)$/,
    )
    expect(addressLines.map(({ textContent }) => textContent)).toEqual([
      'CEP 70000-000',
      'Rua das Flores, 10',
    ])
    expect(main.queryByText('Centro')).toBeNull()
    const stack = await main.findByRole('button', {
      name: 'Ver todos os moradores',
    })
    expect(main.queryByText('Ana')).toBeNull()
    stack.focus()
    await person.keyboard('{Enter}')
    const residents = await screen.findByRole('dialog', { name: 'Moradores' })
    expect(within(residents).getByRole('listitem')).toHaveTextContent('Ana')
    await person.keyboard('{Escape}')
    expect(residents).not.toBeInTheDocument()
    expect(stack).toHaveFocus()
    expect(main.queryByRole('link', { name: 'Voltar' })).toBeNull()
    await person.click(main.getByRole('link', { name: 'Informações gerais' }))
    const cep = await main.findByRole('textbox', { name: 'CEP' })
    expect(cep).toHaveValue('70000-000')
    await person.clear(cep)
    await person.paste('01234567')
    expect(cep).toHaveValue('01234-567')
    await person.click(main.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Informações da casa salvas.')).toBeVisible()
    expect(saveHouse).toHaveBeenCalledWith('01234567')
    expect(await main.findByText('CEP 01234-567')).toBeVisible()
    expect(router.state.location.pathname).toBe('/house')
    await person.click(main.getByRole('link', { name: 'Moradores' }))
    expect(await main.findByRole('heading', { name: 'Núcleo 1' })).toBeVisible()
    const row = main.getByRole('link', { name: /Ana.*Convite pendente/ })
    expect(within(row).getByAltText('')).toHaveAttribute('src', avatar)
    expect(main.getByRole('link', { name: 'Voltar' })).toBeVisible()
    expect(main.queryByText('013870')).toBeNull()
    await person.click(
      main.getByRole('link', { name: /Ana.*Convite pendente/ }),
    )
    expect(await main.findByText('013870')).toBeVisible()
    expect(main.getByText(/\(61\) 99999-9999/)).toBeVisible()
    await person.click(main.getByRole('button', { name: 'Editar morador' }))
    const editor = within(
      await screen.findByRole('dialog', { name: 'Editar morador' }),
    )
    const phone = editor.getByRole('textbox', { name: 'Celular com DDD' })
    expect(phone).toHaveValue('(61) 99999-9999')
    await person.clear(phone)
    await person.paste('+55 11 98888-1234')
    expect(phone).toHaveValue('(11) 98888-1234')
    await person.type(phone, '{Backspace}5')
    expect(phone).toHaveValue('(11) 98888-1235')
    // Reopen the directory after discarding the form.
    await person.click(editor.getByRole('button', { name: 'Cancelar' }))
    const discard = within(
      await screen.findByRole('dialog', { name: 'Descartar alterações?' }),
    )
    await person.click(discard.getByRole('button', { name: 'Descartar' }))
    await person.click(main.getByRole('link', { name: 'Voltar' }))
    await person.click(main.getByRole('link', { name: 'Definir núcleos' }))
    await person.click(
      await main.findByRole('button', { name: 'Editar Núcleo 1' }),
    )
    const groupEditor = within(screen.getByRole('dialog'))
    const residentChoice = groupEditor.getByRole('checkbox', { name: 'Ana' })
    expect(residentChoice).toBeChecked()
    expect(groupEditor.getByAltText('')).toHaveAttribute('src', avatar)
    residentChoice.focus()
    await person.keyboard(' ')
    expect(residentChoice).not.toBeChecked()
    await person.click(groupEditor.getByText('Ana'))
    expect(residentChoice).toBeChecked()
    await person.keyboard('{Escape}')
    const removeButton = await main.findByRole('button', {
      name: 'Excluir Núcleo 1',
    })
    await person.click(removeButton)
    const confirmation = within(
      await screen.findByRole('dialog', { name: 'Excluir Núcleo 1' }),
    )
    await person.click(confirmation.getByRole('button', { name: 'Cancelar' }))
    expect(main.getByText('Núcleo 1')).toBeVisible()
    await person.click(removeButton)
    await person.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Excluir núcleo',
      }),
    )
    expect(await screen.findByText('Núcleo excluído.')).toBeVisible()
    expect(main.queryByText('Núcleo 1')).toBeNull()
    await person.click(main.getByRole('link', { name: 'Voltar' }))
    expect(
      await main.findByRole('heading', { name: 'Sem núcleo' }),
    ).toBeVisible()
    expect(
      main.getByRole('link', { name: /Ana.*Convite pendente/ }),
    ).toBeVisible()
  } finally {
    fetcher.mockRestore()
    complete.mockRestore()
    width.mockRestore()
  }
})
