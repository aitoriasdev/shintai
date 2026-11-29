import { useCallback, useMemo } from 'react'
import { replaceLocationHash } from '@/shared/lib/location-hash/replace-location-hash'
import { useLocationHash } from '@/shared/lib/location-hash/use-location-hash'
import { type DiscoverState, formatDiscoverHash, parseDiscoverHash } from '../model/discover-url'

export interface DiscoverUrlUpdate {
  /** `replace` changes the current history entry instead of adding one, for edits the back button should skip. */
  history?: 'push' | 'replace'
}

/**
 * Discover's search, sort and filters, kept in the URL hash. Each change is a history entry unless told otherwise, so
 * the back button undoes it, and a reload or a shared link opens the same view.
 */
export function useDiscoverUrlState() {
  const hash = useLocationHash()
  const state = useMemo(() => parseDiscoverHash(hash), [hash])
  const setState = useCallback((next: DiscoverState, { history = 'push' }: DiscoverUrlUpdate = {}) => {
    const target = `#${formatDiscoverHash(next)}`
    if (target === window.location.hash) return
    if (history === 'replace') replaceLocationHash(target)
    else window.location.hash = target
  }, [])
  return [state, setState] as const
}
