import { useEffect, useState, type PropsWithChildren } from 'react'
import { observeAccount } from '@/services/firebase/account-access'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: '',
  })
  useEffect(
    () =>
      observeAccount(
        (user) => setState({ user, loading: false, error: '' }),
        (error) =>
          setState({ user: null, loading: false, error: error.message }),
      ),
    [],
  )
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}
