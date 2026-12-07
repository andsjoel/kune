import { useState, type CSSProperties } from 'react'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { Dialog } from '@/components/ui/Dialog'
import type { DirectoryMember } from './member-access-schema'

const tones = ['green', 'purple', 'blue', 'yellow', 'coral']
type Resident = Pick<DirectoryMember, 'id' | 'name' | 'avatar'>

export function ResidentAvatars({ members }: { members: Resident[] }) {
  return (
    <ul className="resident-avatars" aria-label="Moradores">
      {members.map((member, index) => (
        <li key={member.id}>
          <MemberAvatar
            name={member.name}
            src={member.avatar}
            tone={tones[index % tones.length]}
          />
        </li>
      ))}
    </ul>
  )
}

export function ResidentAvatarStack({
  members,
  decorative = false,
}: {
  members: Resident[]
  decorative?: boolean
}) {
  return (
    <span
      className="resident-stack"
      style={{ '--resident-count': members.length } as CSSProperties}
    >
      {members.map((member, index) => (
        <MemberAvatar
          key={member.id}
          name={member.name}
          src={member.avatar}
          tone={tones[index % tones.length]}
          decorative={decorative}
        />
      ))}
    </span>
  )
}

export function ResidentAvatarsDialog({ members }: { members: Resident[] }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog
      title="Moradores"
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          className="resident-stack-trigger"
          aria-label="Ver todos os moradores"
        >
          <ResidentAvatarStack members={members} decorative />
        </button>
      }
    >
      <ul className="resident-list resident-dialog-list">
        {members.map((member, index) => (
          <li key={member.id} className="resident-row">
            <MemberAvatar
              name={member.name}
              src={member.avatar}
              tone={tones[index % tones.length]}
              decorative
            />
            <span className="resident-label">
              <strong>{member.name}</strong>
            </span>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
