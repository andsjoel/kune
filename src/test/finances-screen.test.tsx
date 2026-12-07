import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from 'firebase/auth'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import { AuthContext } from '@/features/auth/auth-context'
import type { Bill, BillDraft } from '@/features/finances/bill-schema'

it('mostra a cota do núcleo no Meu controle e mantém a prévia com arredondamento', async () => {
  const members = ['Dome', 'Bia', 'Caio', 'Dani'].map((name, index) => ({
    id: `m${index}`,
    name,
    avatar: '',
    status: index ? 'pending' : 'active',
  }))
  const groups = members.map((member, index) => ({
    id: `g${index}`,
    name: `Grupo ${index + 1}`,
    members: index === 0 ? [member.id, 'other'] : [member.id],
  }))
  const directory = {
    admin: true,
    house: { name: 'Maceio', zip: '', address: '', district: '', started: '' },
    groups,
    members: [
      ...members,
      { id: 'other', name: 'Outro integrante', avatar: '', status: 'active' },
    ],
  }
  const bills: Bill[] = []
  const paidByMonth = new Map<string, string>()
  const request = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (_url, init) => {
      const { action, bill, month, targetId, paid } = JSON.parse(
        String(init?.body),
      ) as {
        action: string
        bill?: BillDraft
        month: string
        targetId: string
        paid: boolean
      }
      if (action === 'list-bills')
        return Response.json(
          bills.map((bill) => ({
            ...bill,
            paidTargets: paidByMonth.has(month) ? [paidByMonth.get(month)] : [],
          })),
        )
      if (action === 'set-bill-payment') {
        if (paid) paidByMonth.set(month, targetId)
        else paidByMonth.delete(month)
        return Response.json({})
      }
      if (action === 'save-bill' && bill) {
        bills.push({ ...bill, id: 'aluguel' })
        return Response.json({})
      }
      return Response.json(directory)
    })
  const actor = { uid: 'm0', getIdToken: async () => 'teste' } as User
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/finances'],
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
    const profile = within(screen.getByRole('link', { name: 'Meu perfil' }))
    expect(await profile.findByRole('img', { name: 'Dome' })).toBeVisible()
    await person.click(
      await screen.findByRole('button', { name: 'Nova conta' }),
    )
    const editor = within(screen.getByRole('dialog', { name: 'Nova conta' }))
    await person.type(editor.getByLabelText('Nome da conta'), 'Aluguel')
    await person.type(editor.getByLabelText('Valor da conta'), '200000')
    await person.type(editor.getByLabelText('Dia do mês'), '32')
    expect(editor.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    expect(editor.getByText('Informe um vencimento válido.')).toBeVisible()
    await person.clear(editor.getByLabelText('Dia do mês'))
    await person.type(editor.getByLabelText('Dia do mês'), '31')
    expect(editor.getByText(/vale o último dia do mês/)).toBeVisible()
    await person.click(editor.getByRole('radio', { name: 'Núcleos' }))
    for (const { name } of groups.slice(0, 3)) {
      await person.click(editor.getByRole('checkbox', { name }))
    }
    expect(editor.getByText(/3 × R\$\s*666,67/)).toBeVisible()
    expect(
      editor.getByRole('textbox', { name: /Cota de Grupo 1/ }),
    ).toHaveValue('666,67')
    await person.click(editor.getByRole('checkbox', { name: 'Grupo 4' }))
    expect(editor.getByText(/4 × R\$\s*500,00/)).toBeVisible()
    const groupOne = editor.getByRole('textbox', { name: /Cota de Grupo 1/ })
    const groupTwo = editor.getByRole('textbox', { name: /Cota de Grupo 2/ })
    await person.clear(groupOne)
    await person.type(groupOne, '2500')
    expect(
      editor.getByText('As cotas fixas ultrapassam o valor da conta.'),
    ).toBeVisible()
    expect(editor.getByRole('button', { name: 'Salvar' })).toBeDisabled()
    await person.click(
      editor.getByRole('button', {
        name: 'Voltar cota de Grupo 1 ao automático',
      }),
    )
    expect(groupTwo).toHaveValue('500,00')
    await person.clear(groupOne)
    await person.type(groupOne, '800,00')
    expect(groupTwo).toHaveValue('400,00')
    await person.click(editor.getByRole('button', { name: 'Salvar' }))
    const row = await screen.findByRole('button', { name: /Aluguel/ })
    expect(row).toBeVisible()
    const houseTotal = within(
      screen.getByRole('region', { name: /Total mensal da casa/ }),
    )
    expect(houseTotal.getByText(/R\$\s*2\.000,00/)).toBeVisible()
    await person.click(screen.getByRole('tab', { name: 'Meu controle' }))
    expect(screen.getByText('Pendente')).toBeVisible()
    await person.click(screen.getByRole('tab', { name: 'Visão geral' }))
    expect(screen.queryByText('Grupo 2')).toBeNull()
    await person.click(screen.getByRole('button', { name: /Aluguel/ }))
    const details = within(
      await screen.findByRole('dialog', { name: 'Aluguel' }),
    )
    expect(details.getByText('Grupo 2')).toBeVisible()
    expect(details.getByRole('button', { name: 'Editar conta' })).toBeVisible()
    const payment = details.getByRole('checkbox', {
      name: /Pagamento de Grupo 1/,
    })
    expect(payment).not.toBeChecked()
    await person.click(details.getByText('Grupo 1'))
    await waitFor(() => expect(payment).toBeChecked())
    expect(payment.closest('label')).toHaveAttribute('data-paid', 'true')
    await person.keyboard('{Escape}')
    expect(bills[0]).toMatchObject({
      cents: 200000,
      division: 'groups',
      frequency: 'monthly',
      dueDate: { day: 31 },
      shares: [
        { targetId: 'g0', fixedCents: 80000 },
        ...groups.slice(1).map((group) => ({ targetId: group.id })),
      ],
    })
    await person.click(screen.getByRole('tab', { name: 'Meu controle' }))
    const control = within(
      screen.getByRole('tabpanel', { name: 'Meu controle' }),
    )
    const summary = within(
      control.getByRole('region', { name: /Total mensal/ }),
    )
    const accounts = within(
      control.getByRole('region', { name: 'Minhas contas' }),
    )
    expect(accounts.getByRole('heading', { name: 'Aluguel' })).toBeVisible()
    expect(summary.getByText(/R\$\s*800,00/)).toBeVisible()
    expect(accounts.getByText(/R\$\s*800,00/)).toBeVisible()
    expect(accounts.getByText('Pago')).toBeVisible()
    expect(accounts.getByText('Cota compartilhada: Grupo 1')).toBeVisible()
    expect(control.queryByText(/Grupo 2/)).toBeNull()
  } finally {
    request.mockRestore()
  }
})
