import { useCallback, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { MaskedInput } from '@/components/ui/MaskedInput'
import {
  activateAccount,
  checkFirstAccessInvite,
  hasFirstAccessRegistration,
} from '@/services/firebase/account-access'
import { phoneEmail, phoneSchema, pinSchema, inviteSchema } from './credentials'
import { PinInput } from './PinInput'
import { accessErrorMessage } from './access-error'
import { accessKey } from './use-access'

type Step = 'phone' | 'invite' | 'password' | 'confirmation'
const previous = {
  invite: 'phone',
  password: 'invite',
  confirmation: 'password',
} as const

export function FirstAccessForm({ initialInvite }: { initialInvite: string }) {
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [invite, setInvite] = useState(initialInvite)
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const client = useQueryClient()
  const focusStep = useCallback((node: HTMLElement | null) => {
    node?.querySelector('input')?.focus()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      switch (step) {
        case 'phone': {
          const result = phoneSchema.safeParse(phone)
          if (!result.success) throw new Error(result.error.issues[0].message)
          const normalized = result.data
          if (!(await hasFirstAccessRegistration(phoneEmail(normalized)))) {
            throw new Error(
              'Ainda não encontramos um pré-cadastro ativo para este celular.',
            )
          }
          setPhone(normalized)
          setStep('invite')
          break
        }
        case 'invite': {
          const result = inviteSchema.safeParse(invite)
          if (!result.success) throw new Error(result.error.issues[0].message)
          setName(await checkFirstAccessInvite(phoneEmail(phone), result.data))
          setInvite(result.data)
          setStep('password')
          break
        }
        case 'password': {
          if (!pinSchema.safeParse(password).success)
            throw new Error('Escolha uma senha de seis dígitos.')
          if (password === '123456' || password === invite)
            throw new Error(
              'Escolha uma senha diferente do código e de 123456.',
            )
          setConfirmation('')
          setStep('confirmation')
          break
        }
        case 'confirmation': {
          if (password !== confirmation)
            throw new Error('As senhas precisam ser iguais.')
          const uid = await activateAccount(phoneEmail(phone), password, invite)
          await client.cancelQueries({ queryKey: accessKey(uid), exact: true })
          client.setQueryData(accessKey(uid), true)
          break
        }
      }
    } catch (failure) {
      setError(accessErrorMessage(failure, true))
    } finally {
      setBusy(false)
    }
  }
  function goBack() {
    if (step === 'phone') return
    setError('')
    if (step === 'password' || step === 'invite') {
      setPassword('')
      setConfirmation('')
      setName('')
    }
    setStep(previous[step])
  }
  const title =
    step === 'password'
      ? name
        ? 'Olá, ' + name + '. Crie sua senha'
        : 'Crie sua senha'
      : step === 'confirmation'
        ? 'Confirme sua senha'
        : 'Primeiro acesso'
  const description = {
    phone: 'Informe o celular com DDD usado no pré-cadastro.',
    invite: 'Informe o código que você recebeu no convite.',
    password: 'Escolha seis dígitos para entrar no Kune.',
    confirmation: 'Digite novamente os mesmos seis dígitos.',
  }[step]
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          ref={focusStep}
        >
          <h1 className="mt-6">{title}</h1>
          <p className="muted mt-3 mb-6">{description}</p>
          <form
            className="entry-form"
            aria-busy={busy}
            onSubmit={(event) => void submit(event)}
            noValidate
          >
            {step === 'phone' && (
              <>
                <label htmlFor="first-phone">Celular com DDD</label>
                <MaskedInput
                  id="first-phone"
                  mask="cellphone"
                  disabled={busy}
                  value={phone}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'first-access-error' : undefined}
                  onValueChange={(value) => {
                    setPhone(value)
                    setError('')
                  }}
                />
              </>
            )}
            {step === 'invite' && (
              <>
                <label htmlFor="first-invite">Código do convite</label>
                <input
                  id="first-invite"
                  autoComplete="off"
                  inputMode="numeric"
                  disabled={busy}
                  spellCheck={false}
                  maxLength={32}
                  value={invite}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'first-access-error' : undefined}
                  onChange={(event) => {
                    setInvite(event.target.value)
                    setError('')
                  }}
                />
              </>
            )}
            {step === 'password' && (
              <PinInput
                label="Crie sua senha"
                disabled={busy}
                value={password}
                onChange={(value) => {
                  setPassword(value)
                  setError('')
                }}
                error={error}
              />
            )}
            {step === 'confirmation' && (
              <PinInput
                label="Repita a senha"
                disabled={busy}
                value={confirmation}
                onChange={(value) => {
                  setConfirmation(value)
                  setError('')
                }}
                error={error}
              />
            )}
            {(step === 'phone' || step === 'invite') && error && (
              <p id="first-access-error" role="alert" className="field-error">
                {error}
              </p>
            )}
            <Button className="w-full" type="submit" disabled={busy}>
              {busy
                ? 'Aguarde…'
                : step === 'confirmation'
                  ? 'Criar minha conta'
                  : 'Continuar'}
            </Button>
          </form>
          {step === 'phone' ? (
            <Button asChild className="w-full mt-3" variant="outline">
              <Link to="/login">Voltar para o login</Link>
            </Button>
          ) : (
            <Button
              className="w-full mt-3"
              variant="outline"
              onClick={goBack}
              disabled={busy}
            >
              Voltar
            </Button>
          )}
        </motion.section>
      </AnimatePresence>
    </>
  )
}
