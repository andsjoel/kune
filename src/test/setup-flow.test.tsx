import { chooseOption } from './choose-option'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { expect, it, vi } from 'vitest'
import type { User } from 'firebase/auth'
import { AppProviders } from '@/app/providers/AppProviders'
import { householdRoute } from '@/app/router/routes'
import { setupRepository } from '@/features/onboarding/setup-repository'
import { AuthContext } from '@/features/auth/auth-context'

it('mostra o prazo da próxima foto no modal e mantém o nome editável', async () => {
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({
      admin: false,
      members: [
        {
          id: 'dome',
          name: 'Dome',
          avatar: '',
          status: 'active',
          avatarUpdatedAt: Date.now(),
        },
      ],
      groups: [],
      house: {
        name: 'Maceio',
        zip: '',
        address: '',
        district: '',
        started: '',
      },
    }),
  )
  const router = createMemoryRouter([householdRoute], {
    initialEntries: ['/profile/personal-info'],
  })
  const actor = { uid: 'dome', getIdToken: async () => 'teste' } as User
  try {
    render(
      <AppProviders>
        <AuthContext.Provider
          value={{ user: actor, loading: false, error: '' }}
        >
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </AppProviders>,
    )
    expect(await screen.findByLabelText('Nome')).toHaveValue('Dome')
    const form = await editor(userEvent.setup(), 'Editar foto')
    expect(
      form.getByText(/Você pode trocar sua foto novamente em/),
    ).toBeVisible()
    expect(form.queryByLabelText('Nome')).toBeNull()
    expect(form.queryByRole('button', { name: 'Escolher foto' })).toBeNull()
  } finally {
    request.mockRestore()
  }
})

function open(path = '/') {
  const router = createMemoryRouter([householdRoute], {
    initialEntries: [path],
  })
  const person = userEvent.setup()
  return {
    person,
    ...render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    ),
  }
}
async function editor(
  person: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await person.click(await screen.findByRole('button', { name }))
  return within(await screen.findByRole('dialog', { name }))
}
function fill(form: ReturnType<typeof within>, label: string, value: string) {
  fireEvent.change(form.getByLabelText(label, { exact: true }), {
    target: { value },
  })
}

it('salva os dois campos do perfil, cria e edita rotinas e usa a casa Maceio', async () => {
  const profile = open('/profile/personal-info')
  const main = within(await screen.findByRole('main'))
  const name = await main.findByLabelText('Nome')
  fireEvent.change(name, { target: { value: 'Ana' } })
  const photoUrl =
    'https://i.pinimg.com/736x/1f/44/b1/1f44b155a44072c835c790cce714ff34.jpg'
  const photoInput = main.getByLabelText('URL da foto')
  expect(photoInput).toBeVisible()
  expect(main.queryByLabelText('Data de nascimento')).toBeNull()
  fireEvent.change(photoInput, { target: { value: 'pinterest.com/foto.jpg' } })
  await profile.person.click(main.getByRole('button', { name: 'Salvar' }))
  expect(await main.findByRole('alert')).toHaveTextContent(
    'Cole um link de imagem que comece com https:// ou http://.',
  )
  fireEvent.change(photoInput, {
    target: { value: '[Foto](' + photoUrl + ')' },
  })
  await profile.person.click(main.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Perfil salvo.')).toBeVisible()
  expect((await setupRepository.get()).profile.personal?.avatar).toBe(photoUrl)
  profile.unmount()

  const schedule = open('/profile/schedule')
  for (const [title, start, end] of [
    ['Plantão', '22:00', '05:00'],
    ['Trabalho', '09:00', '18:00'],
  ]) {
    const block = await editor(schedule.person, 'Adicionar rotina')
    fill(block, 'Nome da rotina', title)
    await schedule.person.click(
      block.getByRole('button', { name: 'Segunda-feira' }),
    )
    await schedule.person.click(block.getByRole('button', { name: 'Domingo' }))
    if (title === 'Trabalho') {
      await schedule.person.click(block.getByRole('button', { name: 'Salvar' }))
      expect(block.getByText('Informe o horário de início.')).toBeVisible()
      expect(block.getByText('Informe o horário de término.')).toBeVisible()
      expect(block.getByLabelText('De')).toHaveFocus()
      expect(
        block
          .getAllByRole('button')
          .slice(-2)
          .map((button) => button.textContent),
      ).toEqual(['Cancelar', 'Salvar'])
    }
    fill(block, 'De', start)
    fill(block, 'Até', end)
    await schedule.person.click(block.getByRole('button', { name: 'Salvar' }))
    expect(
      await screen.findByRole('button', { name: 'Ver rotina ' + title }),
    ).toBeVisible()
  }
  await schedule.person.click(
    screen.getByRole('button', { name: 'Ver rotina Plantão' }),
  )
  const preview = within(await screen.findByRole('dialog', { name: 'Plantão' }))
  expect(preview.getByText('22:00 às 05:00 do dia seguinte')).toBeVisible()
  await schedule.person.click(preview.getByRole('button', { name: 'Editar' }))
  const edit = within(
    await screen.findByRole('dialog', { name: 'Editar rotina' }),
  )
  expect(edit.getByRole('button', { name: 'Domingo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  fill(edit, 'Nome da rotina', 'Plantão noturno')
  await schedule.person.click(edit.getByRole('button', { name: 'Salvar' }))
  expect(
    await screen.findByRole('dialog', { name: 'Plantão noturno' }),
  ).toBeVisible()
  schedule.unmount()

  const household = open('/house')
  expect(await screen.findByRole('heading', { name: 'Maceio' })).toBeVisible()
  expect(within(screen.getByRole('main')).queryByText('Maceió, AL')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Criar casa' })).toBeNull()
  const houseLinks = within(
    screen.getByRole('navigation', { name: 'Gerenciar a casa' }),
  )
  expect(
    houseLinks.getAllByRole('link').map((link) => link.textContent),
  ).toEqual(['Informações gerais', 'Moradores', 'Ambientes'])
  await household.person.click(
    houseLinks.getByRole('link', { name: 'Moradores' }),
  )
  await household.person.click(
    await screen.findByRole('link', { name: 'Definir núcleos' }),
  )
  const family = await editor(household.person, 'Criar núcleo')
  fill(family, 'Nome do núcleo', 'Núcleo Ana')
  await household.person.click(
    within(family.getByRole('group', { name: 'Integrantes' })).getByRole(
      'checkbox',
      { name: 'Ana' },
    ),
  )
  await household.person.click(family.getByRole('button', { name: 'Salvar' }))
  expect(
    await screen.findByRole('heading', { name: 'Núcleo Ana' }),
  ).toBeVisible()
  household.unmount()

  const areas = open('/house/areas')
  const area = await editor(areas.person, 'Cadastrar ambiente')
  fill(area, 'Nome do ambiente', 'Quarto da Ana')
  await chooseOption(
    areas.person,
    area.getByLabelText('Tipo de acesso'),
    'private',
  )
  await chooseOption(
    areas.person,
    area.getByLabelText('Política de ocupação'),
    'family',
  )
  await chooseOption(
    areas.person,
    area.getByLabelText('Disponibilidade para ocupação'),
    'available',
  )
  await chooseOption(
    areas.person,
    area.getByLabelText('Banheiro privativo vinculado'),
    'new',
  )
  fill(area, 'Nome do novo banheiro', 'Banheiro da Ana')
  await areas.person.click(area.getByRole('button', { name: 'Salvar' }))
  const detail = await screen.findByRole('link', { name: 'Ver Quarto da Ana' })
  await areas.person.click(detail)
  const request = await editor(areas.person, 'Solicitar ocupação')
  await areas.person.click(request.getByLabelText('Núcleo Ana'))
  await areas.person.click(request.getByRole('button', { name: 'Salvar' }))
  await areas.person.click(
    await screen.findByRole('link', { name: 'Pendente' }),
  )
  const decision = await editor(areas.person, 'Aprovar')
  await areas.person.click(decision.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText(/Aprovada · Núcleo Ana/)).toBeVisible()
  const setup = await setupRepository.get()
  areas.unmount()
  const bathroomId = setup.house?.areas.find(
    (space) => space.name === 'Banheiro da Ana',
  )?.id
  const bathroom = open('/house/areas/' + bathroomId)
  expect(await screen.findByText('Ocupação: Núcleo Ana')).toBeVisible()
  expect(setup.profile.schedule).toHaveLength(2)
  expect(setup.profile.schedule[0].title).toBe('Plantão noturno')
  expect(setup.profile.personal?.name).toBe('Ana')
  expect(setup.house?.address).toBe('')
  bathroom.unmount()

  const resources = open('/house/resources')
  const resource = await editor(resources.person, 'Cadastrar recurso')
  fill(resource, 'Nome do recurso', 'Impressora da Ana')
  await chooseOption(
    resources.person,
    resource.getByLabelText('Propriedade'),
    'member',
  )
  await chooseOption(
    resources.person,
    resource.getByLabelText('Proprietário'),
    'Ana',
  )
  await chooseOption(
    resources.person,
    resource.getByLabelText('Compartilhamento'),
    'shared',
  )
  await resources.person.click(resource.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Uso coletivo · Ana')).toBeVisible()
  await resources.person.click(
    screen.getByRole('link', { name: 'Ver e editar Impressora da Ana' }),
  )
  const revisedResource = await editor(resources.person, 'Editar recurso')
  await chooseOption(
    resources.person,
    revisedResource.getByLabelText('Compartilhamento'),
    'approval',
  )
  await resources.person.click(
    revisedResource.getByRole('button', { name: 'Salvar' }),
  )
  expect(await screen.findByText('Mediante autorização · Ana')).toBeVisible()
  resources.unmount()

  const agreements = open('/house/agreements')
  const agreement = await editor(agreements.person, 'Criar combinado')
  fill(agreement, 'Título', 'Respeitar o silêncio')
  fill(agreement, 'Descrição', 'Usar fones após as 22h.')
  await chooseOption(
    agreements.person,
    agreement.getByLabelText('Status'),
    'active',
  )
  await agreements.person.click(
    agreement.getByRole('button', { name: 'Salvar' }),
  )
  expect(
    await screen.findByRole('heading', { name: 'Respeitar o silêncio' }),
  ).toBeVisible()
  expect((await setupRepository.get()).house?.resources[0]).toMatchObject({
    ownership: 'member',
    sharing: 'approval',
  })
}, 20000)

it('mostra três atalhos e separa as tarefas individuais das tarefas da casa', async () => {
  const initial = open()
  const header = within(await screen.findByRole('banner'))
  expect(await header.findByRole('heading', { name: 'Início' })).toBeVisible()
  expect(header.queryByText('Maceio')).toBeNull()
  const shortcuts = within(screen.getByRole('navigation', { name: 'Atalhos' }))
  expect(shortcuts.getAllByRole('link')).toHaveLength(3)
  expect(shortcuts.getByRole('link', { name: 'Perfil' })).toBeVisible()
  expect(
    await screen.findByText('Você não tem tarefas pendentes.'),
  ).toBeVisible()
  expect(screen.queryByText('Retirar o lixo')).toBeNull()
  await initial.person.click(shortcuts.getByRole('link', { name: 'Tarefas' }))
  const planning = within(
    await screen.findByRole('navigation', { name: 'Planejamento de tarefas' }),
  )
  expect(planning.getAllByRole('link').map((link) => link.textContent)).toEqual(
    ['Serviços', 'Rotinas'],
  )
})

it('reúne tema e informações pessoais e volta para Meu perfil', async () => {
  const view = open('/profile')
  const sections = within(
    await screen.findByRole('navigation', { name: 'Seções do perfil' }),
  )
  expect(sections.getAllByRole('link')).toHaveLength(3)
  const theme = within(screen.getByRole('group', { name: 'Tema' }))
  expect(theme.getAllByRole('radio')).toHaveLength(2)
  await view.person.click(theme.getByRole('radio', { name: 'Escuro' }))
  expect(document.documentElement).toHaveClass('dark')
  await view.person.click(theme.getByRole('radio', { name: 'Claro' }))
  expect(document.documentElement).not.toHaveClass('dark')
  await view.person.click(sections.getByRole('link', { name: 'Alimentação' }))
  expect(
    await within(screen.getByRole('banner')).findByRole('heading', {
      name: 'Alimentação',
    }),
  ).toBeVisible()
  expect(await screen.findByText('Em breve.')).toBeVisible()
  expect(
    within(screen.getByRole('banner')).queryByRole('link', { name: 'Voltar' }),
  ).toBeNull()
  await view.person.click(
    within(screen.getByRole('main')).getByRole('link', { name: 'Voltar' }),
  )
  expect(
    await screen.findByRole('heading', { name: 'Meu perfil' }),
  ).toBeVisible()
})
