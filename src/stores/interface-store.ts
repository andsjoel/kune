import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface InterfaceState {
  theme: 'light' | 'dark'
  sidebarCollapsed: boolean
  setTheme: (theme: InterfaceState['theme']) => void
  toggleSidebar: () => void
}

export const useInterfaceStore = create<InterfaceState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    { name: 'kune:interface' },
  ),
)
