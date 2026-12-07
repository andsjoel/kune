import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { MaskedInput } from '@/components/ui/MaskedInput'
import { LoadingState } from '@/components/feedback/States'
import { loginAccount } from '@/services/firebase/account-access'
import { loginSchema, phoneEmail } from './credentials'
import { accessKey, useAccess } from './use-access'
import { FirstAccessForm } from './FirstAccessForm'
import { accessErrorMessage } from './access-error'
import { PinInput } from './PinInput'

function AccountForm() {
  const client = useQueryClient()
  const [error, setError] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [fieldError, setFieldError] = useState<{
    phone?: string
    password?: string
  }>({})
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    const result = loginSchema.safeParse({ phone, password })
    if (!result.success) {
      setFieldError(
        Object.fromEntries(
          result.error.issues.map((issue) => [issue.path[0], issue.message]),
        ),
      )
      return
    }
    setFieldError({})
    setBusy(true)
    try {
      const uid = await loginAccount(
        phoneEmail(result.data.phone),
        result.data.password,
      )
      await client.cancelQueries({ queryKey: accessKey(uid), exact: true })
      client.setQueryData(accessKey(uid), true)
    } catch (failure) {
      setError(accessErrorMessage(failure, false))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="mt-6">Entrar no Kune</h1>
      <p className="muted mt-3 mb-6">
        Entre com seu celular e sua senha de seis dígitos.
      </p>
      <form
        className="entry-form"
        aria-busy={busy}
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <label htmlFor="account-phone">Celular com DDD</label>
        <MaskedInput
          id="account-phone"
          mask="cellphone"
          disabled={busy}
          value={phone}
          aria-invalid={!!fieldError.phone}
          aria-describedby={
            fieldError.phone ? 'account-phone-error' : undefined
          }
          onValueChange={(value) => {
            setPhone(value)
            setFieldError({ ...fieldError, phone: undefined })
            setError('')
          }}
        />
        {fieldError.phone && (
          <p id="account-phone-error" className="field-error" role="alert">
            {fieldError.phone}
          </p>
        )}
        <PinInput
          label="Senha"
          disabled={busy}
          autoComplete="current-password"
          value={password}
          error={fieldError.password}
          onChange={(value) => {
            setPassword(value)
            setFieldError({ ...fieldError, password: undefined })
            setError('')
          }}
        />
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <Button className="w-full" type="submit" disabled={busy}>
          {busy ? 'Aguarde…' : 'Entrar'}
        </Button>
      </form>
      <Button asChild className="w-full mt-3" variant="outline">
        <Link to="/primeiro-acesso">Primeiro acesso</Link>
      </Button>
    </>
  )
}

export function LoginPage() {
  const location = useLocation()
  const [search] = useSearchParams()
  const access = useAccess()
  const activation = location.pathname === '/primeiro-acesso'
  const invite = (search.get('convite') ?? '').trim().toLowerCase()
  const from: unknown = location.state?.from
  const destination =
    !activation &&
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !from.includes('\\')
      ? from
      : '/'
  if (access.loading) return <LoadingState />
  if (access.hasAccess) return <Navigate to={destination} replace />
  return (
    <>
      {access.error && (
        <p className="field-error mt-5" role="alert">
          {access.error}
        </p>
      )}
      {(access.accessError || (access.user && !access.checking)) && (
        <p className="muted mt-5" role="status">
          O acesso desta conta ainda precisa ser confirmado.
        </p>
      )}
      {activation ? (
        <FirstAccessForm key={invite} initialInvite={invite} />
      ) : (
        <AccountForm />
      )}
    </>
  )
}
