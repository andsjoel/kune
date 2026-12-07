import { useLayoutEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, Outlet, useLocation, useNavigationType } from 'react-router'
import { DesktopSidebar } from '@/components/navigation/DesktopSidebar'
import { MobileNavigation } from '@/components/navigation/MobileNavigation'
import { MemberAvatar } from '@/components/common/MemberAvatar'
import { PageTitleSlot } from '@/components/common/page-title-slot'
import { useSession } from '@/features/auth/session-context'
import { useSetup } from '@/features/onboarding/use-setup'
import { useHouseDirectory } from '@/features/members/use-house-directory'

export function HouseholdLayout() {
  const { user } = useSession()
  const { query } = useSetup()
  const directory = useHouseDirectory()
  const resident = directory.query.data?.members.find(
    ({ id }) => id === directory.user?.uid,
  )
  const personal = resident ?? query.data?.profile.personal
  const userName =
    personal?.name || (query.data?.demo ? user.name : 'Meu perfil')
  const { pathname } = useLocation()
  const navigation = useNavigationType()
  const reduceMotion = useReducedMotion()
  const [titleSlot, setTitleSlot] = useState<HTMLDivElement | null>(null)
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    if (navigation !== 'POP') {
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
    main.current?.focus({ preventScroll: true })
  }, [pathname, navigation])

  return (
    <div className="shell">
      <a href="#main-content" className="skip-link">
        Ir ao conteúdo
      </a>
      <DesktopSidebar />
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="topbar-heading" ref={setTitleSlot} />
            <div className="header-actions">
              <Link
                className="button button-ghost button-icon header-notifications"
                to="/notifications"
                aria-label="Notificações"
              >
                <Bell size={21} />
              </Link>
              <Link
                className="profile-link"
                to="/settings"
                aria-label="Meu perfil"
              >
                <MemberAvatar
                  name={userName}
                  tone="purple"
                  src={personal?.avatar}
                />
                <span className="profile-name">{userName}</span>
              </Link>
            </div>
          </div>
        </header>
        <main
          className="page"
          id="main-content"
          aria-labelledby="page-title"
          ref={main}
          tabIndex={-1}
        >
          <motion.div
            key={pathname}
            className="route-content"
            initial={reduceMotion ? false : { opacity: 0.65, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <PageTitleSlot.Provider value={titleSlot}>
              <Outlet />
            </PageTitleSlot.Provider>
          </motion.div>
        </main>
        <MobileNavigation />
      </div>
    </div>
  )
}
