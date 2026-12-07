import { Megaphone } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/common/PageHeader'
import { announcements } from '@/mocks/fixtures'
import { AnnouncementList } from './AnnouncementList'

export function CommunityPage() {
  return (
    <>
      <PageHeader
        title="Comunidade"
        description="Compartilhem avisos e mantenham a casa em sintonia."
      />
      <section className="card">
        <SectionHeader title="Mural da casa" icon={Megaphone} tone="coral" />
        <AnnouncementList announcements={announcements} />
      </section>
    </>
  )
}
