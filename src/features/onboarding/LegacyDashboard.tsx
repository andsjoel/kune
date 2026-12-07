import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { LegacyModule } from './LegacyModule'
export function LegacyDashboard() {
  return (
    <LegacyModule title="Painel de demonstração">
      <DashboardPage />
    </LegacyModule>
  )
}
