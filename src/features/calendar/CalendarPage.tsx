import { CalendarDays } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { upcomingEvents } from '@/mocks/fixtures'
import { EventList } from './EventList'

export function CalendarPage() {
  return (
    <>
      <PageHeader
        title="Calendário"
        description="Encontros, compromissos e planos da casa em um só lugar."
      />
      <section className="card">
        <SectionHeader
          title="Próximos eventos"
          icon={CalendarDays}
          tone="purple"
        />
        <EventList events={upcomingEvents(new Date())} />
      </section>
    </>
  )
}
