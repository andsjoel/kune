import { useEffect, useState, type PropsWithChildren } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { DemoSessionProvider } from '@/features/auth/DemoSessionProvider'
import { useInterfaceStore } from '@/stores/interface-store'

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  const theme = useInterfaceStore((state) => state.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <DemoSessionProvider>{children}</DemoSessionProvider>
        <Toaster theme={theme} richColors position="top-center" />
      </MotionConfig>
    </QueryClientProvider>
  )
}
