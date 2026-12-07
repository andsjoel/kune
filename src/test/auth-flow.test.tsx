import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import type { User } from 'firebase/auth'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/routes'
import { AuthProvider } from '@/features/auth/AuthProvider'
import {
  activateAccount,
  checkFirstAccessInvite,
  hasFirstAccessRegistration,
  loginAccount,
  observeAccount,
  readAccountAccess,
  logoutAccount,
} from '@/services/firebase/account-access'

vi.mock('@/services/firebase/account-access', () => ({
  activateAccount: vi.fn(),
  checkFirstAccessInvite: vi.fn(),
  hasFirstAccessRegistration: vi.fn(),
  loginAccount: vi.fn(),
  observeAccount: vi.fn(),
  readAccountAccess: vi.fn(),
  logoutAccount: vi.fn(),
}))

const owner = { uid: 'test-owner' } as User
const code = '1234567890abcdef'.repeat(2)
let onChange: (current: User | null) => void

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(observeAccount).mockImplementation((listener) => {
    onChange = listener
    listener(null)
    return () => {}
  })
  vi.mocked(readAccountAccess).mockResolvedValue(true)
  vi.mocked(hasFirstAccessRegistration).mockResolvedValue(true)
  vi.mocked(checkFirstAccessInvite).mockResolvedValue('Marina')
  vi.mocked(loginAccount).mockImplementation(async () => {
    onChange(owner)
    return owner.uid
  })
  vi.mocked(activateAccount).mockImplementation(async () => {
    onChange(owner)
    return owner.uid
  })
  vi.mocked(logoutAccount).mockImplementation(async () => onChange(null))
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const person = userEvent.setup()
  render(
    <AppProviders>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppProviders>,
  )
  return { router, person }
}

describe('acesso ao Kune', () => {
  it('abre o login na raiz e bloqueia rotas internas sem sessão', async () => {
    const { router } = open('/')
    expect(
      await screen.findByRole('heading', { name: 'Entrar no Kune' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('normaliza o celular, mantém zeros na senha e restaura o destino', async () => {
    const { person, router } = open('/settings')
    await person.type(
      await screen.findByLabelText('Celular com DDD'),
      '+55 (61) 99999-9999',
    )
    await person.type(screen.getByLabelText('Senha'), '001234')
    await person.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(loginAccount).toHaveBeenCalledWith(
      '61999999999@kune.account',
      '001234',
    )
    expect(
      await screen.findByRole('heading', { name: 'Meu perfil' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/settings')
    await person.click(screen.getByRole('button', { name: 'Encerrar sessão' }))
    expect(
      await screen.findByRole('heading', { name: 'Entrar no Kune' }),
    ).toBeVisible()
  })

  it.each([code, '004372'])(
    'exige pré-cadastro, valida o convite %s e só cria a conta com senhas iguais',
    async (invite) => {
      const { person } = open('/primeiro-acesso?convite=' + invite)
      await person.type(
        await screen.findByLabelText('Celular com DDD'),
        '61999999999',
      )
      expect(screen.queryByLabelText('Código do convite')).toBeNull()
      expect(screen.queryByLabelText('Crie sua senha')).toBeNull()
      await person.click(screen.getByRole('button', { name: 'Continuar' }))
      expect(await screen.findByLabelText('Código do convite')).toHaveValue(
        invite,
      )
      expect(hasFirstAccessRegistration).toHaveBeenCalledWith(
        '61999999999@kune.account',
      )
      expect(screen.queryByLabelText('Crie sua senha')).toBeNull()
      await person.click(screen.getByRole('button', { name: 'Continuar' }))
      await waitFor(() =>
        expect(
          screen.getByRole('heading', { name: 'Olá, Marina. Crie sua senha' }),
        ).toBeVisible(),
      )
      expect(checkFirstAccessInvite).toHaveBeenCalledWith(
        '61999999999@kune.account',
        invite,
      )
      const pin = screen.getByLabelText('Crie sua senha')
      await person.type(pin, '123456')
      await person.click(screen.getByRole('button', { name: 'Continuar' }))
      expect(
        await screen.findByText(
          'Escolha uma senha diferente do código e de 123456.',
        ),
      ).toBeVisible()
      await person.clear(pin)
      await person.type(pin, 'a001234')
      expect(pin).toHaveValue('001234')
      expect(
        pin.closest('.pin-field')?.querySelectorAll('[data-filled="true"]'),
      ).toHaveLength(6)
      await person.click(screen.getByRole('button', { name: 'Continuar' }))
      await person.type(
        await screen.findByLabelText('Repita a senha'),
        '123457',
      )
      await person.click(
        screen.getByRole('button', { name: 'Criar minha conta' }),
      )
      expect(
        await screen.findByText('As senhas precisam ser iguais.'),
      ).toBeVisible()
      expect(activateAccount).not.toHaveBeenCalled()
      await person.clear(screen.getByLabelText('Repita a senha'))
      await person.type(screen.getByLabelText('Repita a senha'), '001234')
      await person.click(
        screen.getByRole('button', { name: 'Criar minha conta' }),
      )
      await waitFor(() =>
        expect(activateAccount).toHaveBeenCalledWith(
          '61999999999@kune.account',
          '001234',
          invite,
        ),
      )
      expect(
        await screen.findByRole('heading', { name: 'Início' }),
      ).toBeVisible()
    },
  )

  it('mantém o usuário na primeira etapa se o celular não tiver pré-cadastro', async () => {
    vi.mocked(hasFirstAccessRegistration).mockResolvedValue(false)
    const { person } = open('/primeiro-acesso')
    await person.type(
      await screen.findByLabelText('Celular com DDD'),
      '61999999999',
    )
    await person.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ainda não encontramos um pré-cadastro',
    )
    expect(screen.queryByLabelText('Código do convite')).toBeNull()
    expect(checkFirstAccessInvite).not.toHaveBeenCalled()
  })

  it('mantém a etapa de convite se o código não corresponder ao celular', async () => {
    vi.mocked(checkFirstAccessInvite).mockRejectedValue(
      new Error('Convite inválido ou expirado.'),
    )
    const { person } = open('/primeiro-acesso?convite=' + code)
    await person.type(
      await screen.findByLabelText('Celular com DDD'),
      '61999999999',
    )
    await person.click(screen.getByRole('button', { name: 'Continuar' }))
    await screen.findByLabelText('Código do convite')
    await person.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Convite inválido ou expirado.',
    )
    expect(screen.queryByLabelText('Crie sua senha')).toBeNull()
    expect(activateAccount).not.toHaveBeenCalled()
  })

  it('bloqueia a sessão do Authentication quando falta liberação no Firestore', async () => {
    vi.mocked(observeAccount).mockImplementation((listener) => {
      listener(owner)
      return () => {}
    })
    vi.mocked(readAccountAccess).mockResolvedValue(false)
    open('/house')
    expect(
      await screen.findByRole('heading', { name: 'Entrar no Kune' }),
    ).toBeVisible()
    expect(
      await screen.findByText(
        'O acesso desta conta ainda precisa ser confirmado.',
      ),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Nossa casa' })).toBeNull()
  })
})
