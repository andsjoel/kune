import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from './providers/AppProviders'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { routes } from './router/routes'

const router = createBrowserRouter(routes)

export function App() {
  return (
    <AppProviders>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </AppProviders>
  )
}
