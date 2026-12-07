import { Link, Navigate, useRouteError, type RouteObject } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ModulePreview } from '@/components/common/ModulePreview'
import { PageHeader } from '@/components/common/PageHeader'
import { LoadingState } from '@/components/feedback/States'
import { NAVIGATION } from '@/config/navigation'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAccess } from '@/features/auth/RequireAccess'
import { CalendarPage } from '@/features/calendar/CalendarPage'
import { CommunityPage } from '@/features/community/CommunityPage'
import { FinancesPage } from '@/features/finances/FinancesPage'
import { HousePage } from '@/features/households/HousePage'
import { MembersPage } from '@/features/members/MembersPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { HouseholdLayout } from '@/layouts/HouseholdLayout'
import { PublicLayout } from '@/layouts/PublicLayout'
import { AreasPage } from '@/features/areas/AreasPage'
import { FamiliesPage } from '@/features/family-units/FamiliesPage'
import { OccupancyPage } from '@/features/occupancy/OccupancyPage'
import { ResourcesPage } from '@/features/resources/ResourcesPage'
import { AgreementsPage } from '@/features/agreements/AgreementsPage'
import { LegacyModule } from '@/features/onboarding/LegacyModule'

function RouteError() {
  const error = useRouteError()
  return (
    <main className="public-layout">
      <div className="card public-card" role="alert">
        <h1>Algo saiu do esperado</h1>
        <p className="muted my-4">Ocorreu um erro ao abrir esta página.</p>
        {error != null && (
          <Button asChild>
            <a href="/">Voltar ao início</a>
          </Button>
        )}
      </div>
    </main>
  )
}
function NotFound() {
  return (
    <>
      <PageHeader title="Página não encontrada" />
      <section className="card">
        <p className="muted my-4">
          O endereço pode ter mudado ou estar incorreto.
        </p>
        <Button asChild>
          <Link to="/">Voltar ao início</Link>
        </Button>
      </section>
    </>
  )
}

function PageFallback() {
  return (
    <main className="page">
      <LoadingState />
    </main>
  )
}

export const householdRoute: RouteObject = {
  path: '/',
  Component: HouseholdLayout,
  ErrorBoundary: RouteError,
  HydrateFallback: PageFallback,
  children: [
    {
      index: true,
      lazy: async () => ({
        Component: (await import('@/features/onboarding/WorkspaceDashboard'))
          .WorkspaceDashboard,
      }),
    },
    {
      path: NAVIGATION.routines.path,
      lazy: async () => ({
        Component: (await import('@/features/routines/OccurrencesPage'))
          .OccurrencesPage,
      }),
    },
    { path: '/routines', element: <Navigate to="/tasks" replace /> },
    {
      path: '/routines/occurrences',
      element: <Navigate to="/tasks" replace />,
    },
    {
      path: '/routines/services',
      element: <Navigate to="/tasks/services" replace />,
    },
    {
      path: '/routines/tasks',
      element: <Navigate to="/tasks/routines" replace />,
    },
    {
      path: '/routines/planning',
      element: <Navigate to="/tasks/routines" replace />,
    },
    {
      path: '/tasks/:catalog',
      lazy: async () => ({
        Component: (await import('@/features/routines/PlanningPage'))
          .PlanningPage,
      }),
    },
    {
      path: NAVIGATION.finances.path,
      element: <FinancesPage />,
    },
    {
      path: NAVIGATION.shopping.path,
      lazy: async () => ({
        Component: (await import('@/features/shopping/MarketPage')).MarketPage,
      }),
    },
    {
      path: NAVIGATION.calendar.path,
      element: (
        <LegacyModule title="Calendário">
          <CalendarPage />
        </LegacyModule>
      ),
    },
    { path: NAVIGATION.house.path, Component: HousePage },
    { path: NAVIGATION.members.path, Component: MembersPage },
    {
      path: NAVIGATION.community.path,
      element: (
        <LegacyModule title="Comunidade">
          <CommunityPage />
        </LegacyModule>
      ),
    },
    { path: NAVIGATION.profile.path, Component: ProfilePage },
    { path: NAVIGATION.settings.path, Component: ProfilePage },
    { path: '/onboarding', element: <Navigate to="/" replace /> },
    { path: '/onboarding/profile', Component: ProfilePage },
    { path: '/onboarding/house', Component: HousePage },
    { path: '/profile/:section', Component: ProfilePage },
    { path: '/house/edit', Component: HousePage },
    { path: '/house/members/:memberId', Component: MembersPage },
    { path: '/house/families/:familyId?', Component: FamiliesPage },
    { path: '/house/areas/:areaId?', Component: AreasPage },
    { path: '/house/occupancy', Component: OccupancyPage },
    { path: '/house/occupancy/requests', Component: OccupancyPage },
    { path: '/house/resources/:resourceId?', Component: ResourcesPage },
    { path: '/house/agreements/:agreementId?', Component: AgreementsPage },
    {
      path: '/demo/dashboard',
      lazy: async () => ({
        Component: (await import('@/features/onboarding/LegacyDashboard'))
          .LegacyDashboard,
      }),
    },
    {
      path: NAVIGATION.meals.path,
      element: (
        <ModulePreview
          title="Alimentação"
          description="Organizem as refeições e planejem o cardápio da casa."
          emptyTitle="O cardápio está em aberto"
          emptyDescription="O planejamento de refeições será disponibilizado em breve."
        />
      ),
    },
    {
      path: NAVIGATION.maintenance.path,
      element: (
        <ModulePreview
          title="Manutenção"
          description="Acompanhem os reparos e os cuidados com os espaços compartilhados."
          emptyTitle="Nenhum reparo registrado"
          emptyDescription="O registro de solicitações será disponibilizado em breve."
        />
      ),
    },
    {
      path: NAVIGATION.notifications.path,
      element: (
        <ModulePreview
          title="Notificações"
          description="Acompanhe os lembretes e novidades da casa."
          emptyTitle="Tudo em dia por aqui"
          emptyDescription="Os lembretes da casa aparecerão aqui quando estiverem disponíveis."
        />
      ),
    },
    { path: '*', Component: NotFound },
  ],
}

export const routes: RouteObject[] = [
  {
    Component: PublicLayout,
    ErrorBoundary: RouteError,
    children: [
      { path: '/login', Component: LoginPage },
      { path: '/primeiro-acesso', Component: LoginPage },
    ],
  },
  { Component: RequireAccess, children: [householdRoute] },
]
