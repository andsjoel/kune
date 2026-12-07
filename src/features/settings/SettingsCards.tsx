import { LogOut, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { useInterfaceStore } from '@/stores/interface-store'
import { logoutAccount } from '@/services/firebase/account-access'
import { useAuth } from '@/features/auth/auth-context'

const themes = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Escuro', Icon: Moon },
] as const

export function SettingsCards() {
  const theme = useInterfaceStore((s) => s.theme)
  const setTheme = useInterfaceStore((s) => s.setTheme)
  const { user } = useAuth()
  const client = useQueryClient()
  const [leaving, setLeaving] = useState(false)
  async function logout() {
    setLeaving(true)
    try {
      await logoutAccount()
      client.removeQueries({ queryKey: ['accountAccess'] })
      client.removeQueries({ queryKey: ['setup'] })
      client.removeQueries({ queryKey: ['house-directory'] })
      client.removeQueries({ queryKey: ['scale'] })
    } catch {
      toast.error('Não foi possível sair. Tente novamente.')
      setLeaving(false)
    }
  }
  return (
    <>
      <fieldset className="card settings-card">
        <legend className="sr-only">Tema</legend>
        <div className="theme-options">
          {themes.map(({ value, label, Icon }) => (
            <label className="theme-option" key={value}>
              <input
                type="radio"
                name="theme"
                className="sr-only"
                value={value}
                checked={theme === value}
                onChange={() => setTheme(value)}
              />
              <Icon size={20} aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {user && (
        <Button
          variant="outline"
          className="card settings-card session-card"
          disabled={leaving}
          onClick={() => void logout()}
        >
          <LogOut size={20} aria-hidden="true" />
          {leaving ? 'Encerrando sessão…' : 'Encerrar sessão'}
        </Button>
      )}
    </>
  )
}
