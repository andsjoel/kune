import {
  ChevronRight,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { NAVIGATION, SIDEBAR_SECTIONS } from '@/config/navigation'
import { useSession } from '@/features/auth/session-context'
import { useSetup } from '@/features/onboarding/use-setup'
import { useHouseDirectory } from '@/features/members/use-house-directory'
import { HOUSE } from '@/config/house'
import { useInterfaceStore } from '@/stores/interface-store'
import { AppLogo } from './AppLogo'
import { Button } from '@/components/ui/Button'

export function DesktopSidebar() {
  const { household } = useSession()
  const { query } = useSetup()
  const { query: directory } = useHouseDirectory()
  const house = query.data?.house
  const houseName = directory.data?.house.name || house?.name || HOUSE.name
  const location = house
    ? [house.city, house.state].filter(Boolean).join(', ')
    : query.data?.demo
      ? household.location
      : ''
  const collapsed = useInterfaceStore((s) => s.sidebarCollapsed)
  const toggle = useInterfaceStore((s) => s.toggleSidebar)
  const PanelIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <aside className="sidebar" data-collapsed={collapsed}>
      <div className="sidebar-brand">
        <AppLogo compact={collapsed} />
      </div>
      <Link to="/house" className="house-switch" title={houseName}>
        <span className="module-icon" data-tone="green">
          <MapPin size={19} />
        </span>
        {!collapsed && (
          <>
            <span className="grow min-w-0">
              <strong>{houseName}</strong>
              <small>{location}</small>
            </span>
            <ChevronRight size={15} />
          </>
        )}
      </Link>
      <nav aria-label="Menu principal" className="sidebar-nav">
        {SIDEBAR_SECTIONS.map((group) => (
          <div key={group.id} className="sidebar-group">
            {!collapsed && (
              <p className="eyebrow sidebar-label">{group.label}</p>
            )}
            {Object.values(NAVIGATION)
              .filter((item) => item.category === group.id)
              .map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end
                  title={label}
                  aria-label={label}
                  className="sidebar-link"
                >
                  <Icon size={20} />
                  {!collapsed && label}
                </NavLink>
              ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <NavLink
          to="/settings"
          className="sidebar-link"
          title="Configurações"
          aria-label="Configurações"
        >
          <Settings size={20} />
          {!collapsed && 'Configurações'}
        </NavLink>
        <Button
          variant="ghost"
          onClick={toggle}
          size={collapsed ? 'icon' : 'default'}
          aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          <PanelIcon size={20} />
          {!collapsed && 'Recolher menu'}
        </Button>
      </div>
    </aside>
  )
}
