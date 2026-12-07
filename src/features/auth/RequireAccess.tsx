import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingState } from '@/components/feedback/States'
import { useAccess } from './use-access'

export function RequireAccess() {
  const access = useAccess()
  const { pathname, search, hash } = useLocation()
  if (access.loading || access.checking)
    return (
      <main className="page">
        <LoadingState />
      </main>
    )
  if (!access.hasAccess)
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: pathname + search + hash }}
      />
    )
  return <Outlet />
}
