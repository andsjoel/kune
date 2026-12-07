import { Outlet } from 'react-router'
import { AppLogo } from '@/components/navigation/AppLogo'

export function PublicLayout() {
  return (
    <main className="public-layout">
      <div className="card public-card">
        <AppLogo />
        <Outlet />
      </div>
    </main>
  )
}
