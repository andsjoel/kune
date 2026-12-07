import { motion, useReducedMotion } from 'motion/react'
import { NavLink } from 'react-router'
import { MOBILE_NAV, NAVIGATION } from '@/config/navigation'

export function MobileNavigation() {
  const reduceMotion = useReducedMotion()
  return (
    <nav className="mobile-nav" aria-label="Menu inferior">
      {MOBILE_NAV.map((id) => {
        const { icon: Icon, path, mobileLabel } = NAVIGATION[id]
        return (
          <NavLink key={id} to={path} end={id !== 'house'}>
            {({ isActive }) => (
              <>
                <span className="mobile-nav-icon" aria-hidden="true">
                  {isActive && (
                    <motion.span
                      className="mobile-nav-indicator"
                      layoutId={
                        reduceMotion ? undefined : 'selected-mobile-tab'
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.22,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  )}
                  <Icon size={22} />
                </span>
                <span className="mobile-nav-label">{mobileLabel}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
