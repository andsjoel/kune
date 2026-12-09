import { CalendarClock, CookingPot, UserRound } from 'lucide-react'
import { Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { ShortcutCard } from '@/components/common/ShortcutCard'
import { ErrorState, LoadingState } from '@/components/feedback/States'
import { useSetup } from '@/features/onboarding/use-setup'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { SettingsCards } from '@/features/settings/SettingsCards'
import { PersonalInfoForm } from './PersonalInfoForm'
import { ScheduleCards } from './ScheduleCards'

const sections = {
  'personal-info': {
    title: 'Informações pessoais',
    icon: UserRound,
    tone: 'green',
  },
  schedule: { title: 'Minha rotina', icon: CalendarClock, tone: 'purple' },
  food: { title: 'Alimentação', icon: CookingPot, tone: 'orange' },
} as const

export function ProfilePage() {
  const { section } = useParams()
  if (!section)
    return (
      <>
        <PageHeader title="Meu perfil" />
        <div className="profile-links">
          <nav className="profile-links" aria-label="Seções do perfil">
            {Object.entries(sections).map(([path, item]) => (
              <ShortcutCard
                key={path}
                to={'/profile/' + path}
                layout="row"
                {...item}
              />
            ))}
          </nav>
          <SettingsCards />
        </div>
      </>
    )
  if (!Object.hasOwn(sections, section))
    return <Navigate to="/settings" replace />
  return <ProfileSection section={section as keyof typeof sections} />
}

function ProfileSection({ section }: { section: keyof typeof sections }) {
  const { query } = useSetup()
  const directory = useHouseDirectory()

  if (query.isPending) return <LoadingState />
  if (query.isError) return <ErrorState onRetry={query.refetch} />
  const resident = directory.query.data?.members.find(
    ({ id }) => id === directory.user?.uid,
  )
  const personal = query.data.profile.personal
  const profile = resident ?? personal

  return (
    <>
      <PageHeader title={sections[section].title} backTo="/settings" />
      {section === 'personal-info' &&
        (directory.user && directory.query.isPending ? (
          <LoadingState />
        ) : (
          <PersonalInfoForm personal={profile} />
        ))}
      {section === 'schedule' && (
        <ScheduleCards blocks={query.data.profile.schedule} />
      )}
      {section === 'food' && (
        <div className="card narrow-panel">
          <p className="muted">Em breve.</p>
        </div>
      )}
    </>
  )
}
