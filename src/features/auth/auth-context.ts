import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'

export type AuthState = { user: User | null; loading: boolean; error: string }
export const AuthContext = createContext<AuthState>({
  user: null,
  loading: false,
  error: '',
})
export function useAuth() {
  return useContext(AuthContext)
}
