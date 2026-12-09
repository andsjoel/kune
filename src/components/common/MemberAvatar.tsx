import { Avatar } from 'radix-ui'
import type { ComponentProps } from 'react'
import { avatarReference } from '@/lib/avatar-reference'
import { ResidentAvatarImage } from '@/services/firebase/ResidentAvatarImage'

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
}
export function MemberAvatar({
  name,
  tone = 'green',
  src,
  decorative = false,
  onLoadingStatusChange,
}: {
  name: string
  tone?: string
  src?: string
  decorative?: boolean
  onLoadingStatusChange?: ComponentProps<
    typeof Avatar.Image
  >['onLoadingStatusChange']
}) {
  return (
    <Avatar.Root
      className="avatar"
      data-tone={tone}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : name}
      title={decorative ? undefined : name}
    >
      {src &&
        (avatarReference.test(src) ? (
          <ResidentAvatarImage
            reference={src}
            alt=""
            onLoadingStatusChange={onLoadingStatusChange}
          />
        ) : (
          <Avatar.Image
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            onLoadingStatusChange={onLoadingStatusChange}
          />
        ))}
      <Avatar.Fallback aria-hidden="true">{initials(name)}</Avatar.Fallback>
    </Avatar.Root>
  )
}
export function AvatarGroup({ names }: { names: string[] }) {
  const tones = ['yellow', 'purple', 'coral', 'blue']
  return (
    <div className="avatar-group">
      {names.map((name, i) => (
        <MemberAvatar key={name} name={name} tone={tones[i % tones.length]} />
      ))}
    </div>
  )
}
