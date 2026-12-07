import { MemberAvatar } from '@/components/common/MemberAvatar'
import { EmptyState } from '@/components/feedback/States'
import { members } from '@/mocks/fixtures'
import type { Announcement } from '@/types/domain'

export function AnnouncementList({
  announcements,
}: {
  announcements: Announcement[]
}) {
  if (!announcements.length)
    return (
      <EmptyState
        title="Mural tranquilo"
        description="Os avisos dos moradores vão aparecer aqui."
      />
    )
  return (
    <ul className="announcement-list">
      {announcements.map((announcement) => {
        const author =
          members.find((member) => member.id === announcement.authorId)?.name ??
          'Casa'
        return (
          <li key={announcement.id}>
            <MemberAvatar name={author} tone="coral" />
            <div>
              <h3 className="card-title">{announcement.title}</h3>
              <p className="muted text-sm mt-1">{announcement.body}</p>
              <p className="text-xs muted mt-2">{author}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
