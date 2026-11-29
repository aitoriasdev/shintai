import { useCallback, useMemo } from 'react'
import { useLocationHash } from '@/shared/lib/use-location-hash'
import { type DiscoverState, formatDiscoverHash, parseDiscoverHash } from '../model/discover-url'

/**
 * Discover's sort and filters, kept in the URL hash. Each change is a history entry, so the back button undoes it,
 * and a reload or a shared link opens the same view.
 */
export function useDiscoverUrlState() {
  const hash = useLocationHash()
  const state = useMemo(() => parseDiscoverHash(hash), [hash])
  const setState = useCallback((next: DiscoverState) => {
    const target = `#${formatDiscoverHash(next)}`
    if (target !== window.location.hash) window.location.hash = target
  }, [])
  return [state, setState] as const
}
