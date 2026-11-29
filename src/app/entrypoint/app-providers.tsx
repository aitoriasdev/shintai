import { QueryClientProvider } from '@tanstack/react-query'
import { LazyMotion, MotionConfig } from 'motion/react'
import { type ReactNode, useSyncExternalStore } from 'react'
import { getAccessibilitySettings, subscribeToAccessibility } from '@/widgets/app-header/model/accessibility-store'
import { loadMotionFeatures } from './load-motion-features'
import { queryClient } from './query-client'

/**
 * React Query + Motion (lazy-loaded DOM animations only). Motion honours the OS "reduce motion" setting; the
 * accessibility menu's "Reduce motion" switch turns it on even when the OS doesn't ask for it.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const { reduceMotion } = useSyncExternalStore(subscribeToAccessibility, getAccessibilitySettings)

  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  )
}
