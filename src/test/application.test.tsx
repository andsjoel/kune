import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'

import { emptySetup, SETUP_KEY } from '@/features/onboarding/setup-repository'

function open(path = '/') {
  if (!localStorage.getItem(SETUP_KEY))
    localStorage.setItem(
      SETUP_KEY,
      JSON.stringify({ ...emptySetup(), demo: true }),
    )
  const person = userEvent.setup()
  const router = createMemoryRouter([householdRoute], {
    initialEntries: [path],
  })
  const view = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { person, ...view }
}

describe('Kune', () => {
  it('mostra a saudação, a casa e os dados demonstrativos', async () => {
    open('/demo/dashboard')
    expect(
      await screen.findByRole('heading', { level: 1, name: /Marina/ }),
    ).toBeVisible()
    expect(screen.getByText('Sessão demonstrativa')).toBeVisible()
    expect(await screen.findByText('Retirar o lixo')).toBeVisible()
    expect(screen.getByText('Almoço coletivo')).toBeVisible()
    expect(screen.getByText('Leite integral')).toBeVisible()
  })

  it('navega do início até Rotinas, Finanças e Nossa casa', async () => {
    const { person } = open()
    const menu = await screen.findByRole('navigation', {
      name: 'Menu inferior',
    })
    for (const [link, title] of [
      ['Tarefas', 'Tarefas'],
      ['Finanças', 'Finanças'],
      ['Casa', 'Nossa casa'],
    ]) {
      await person.click(within(menu).getByRole('link', { name: link }))
      expect(
        await screen.findByRole('heading', { level: 1, name: title }),
      ).toBeVisible()
    }
    await person.click(
      within(
        screen.getByRole('navigation', { name: 'Menu principal' }),
      ).getByRole('link', {
        name: 'Calendário',
      }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Calendário', level: 1 }),
    ).toBeVisible()
  })

  it('atualiza a tarefa e o progresso ao remontar o app', async () => {
    const { person, unmount } = open('/demo/dashboard')
    const progress = screen.findByRole('progressbar', {
      name: 'Progresso da casa',
    })
    expect(await progress).toHaveAttribute('aria-valuenow', '50')
    await person.click(
      await screen.findByRole('button', { name: 'Concluir Retirar o lixo' }),
    )
    expect(await screen.findByText('63%')).toBeVisible()
    expect(await progress).toHaveAttribute('aria-valuenow', '63')
    expect(
      screen.getByRole('button', { name: 'Retirar o lixo concluída' }),
    ).toBeDisabled()

    unmount()
    open('/demo/dashboard')
    expect(await screen.findByText('63%')).toBeVisible()
  })

  it('valida o diálogo de adição e salva uma tarefa', async () => {
    const { person } = open('/demo/dashboard')
    const trigger = await screen.findByRole('button', {
      name: 'Adicionar tarefa',
    })
    await person.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Adicionar tarefa' })
    const submit = within(dialog).getByRole('button', { name: 'Adicionar' })
    await person.click(submit)
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Digite pelo menos dois caracteres.',
    )
    await person.type(
      within(dialog).getByRole('textbox', { name: 'Nome' }),
      'Limpar a varanda',
    )
    await person.click(submit)
    expect(await screen.findByText('Limpar a varanda')).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('adiciona um item e permite marcar e desmarcar a compra', async () => {
    const { person } = open('/shopping')
    await person.click(
      await screen.findByRole('button', { name: 'Adicionar item' }),
    )
    const dialog = screen.getByRole('dialog', {
      name: 'Adicionar item de compra',
    })
    await person.type(
      within(dialog).getByRole('textbox', { name: 'Nome' }),
      'Aveia',
    )
    await person.click(
      within(dialog).getByRole('button', { name: 'Adicionar' }),
    )
    await person.click(
      await screen.findByRole('button', {
        name: 'Compra de Aveia',
        pressed: false,
      }),
    )
    const bought = await screen.findByRole('button', {
      name: 'Compra de Aveia',
      pressed: true,
    })
    await person.click(bought)
    expect(
      await screen.findByRole('button', {
        name: 'Compra de Aveia',
        pressed: false,
      }),
    ).toBeVisible()
  })

  it('fecha o diálogo com Escape e devolve o foco ao acionador', async () => {
    const { person } = open('/demo/dashboard')
    const trigger = await screen.findByRole('button', {
      name: 'Adicionar tarefa',
    })
    await person.click(trigger)
    expect(screen.getByRole('dialog')).toBeVisible()
    await person.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })

  it('exibe uma página de retorno para endereços desconhecidos', async () => {
    const { person } = open('/nao-existe')
    await person.click(screen.getByRole('link', { name: 'Voltar ao início' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Início' }),
    ).toBeVisible()
  })
})
