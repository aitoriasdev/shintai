import { useCallback, useMemo, useState } from 'react'
import { useLocationHash } from '@/shared/lib/location-hash/use-location-hash'
import type { AppView } from '@/widgets/app-header/model/app-view'

/** The view is the hash up to any `?`: `#library`, or `#discover?sort=newest` (the rest is the view's own state). */
function viewOf(hash: string): AppView {
  return hash.split('?')[0] === '#library' ? 'library' : 'discover'
}

/**
 * Current view, mirrored in the URL hash so reloads and the back button keep working, and where each view's link
 * leads. Discover's link returns to the last Discover hash, so its search, sort and filters survive a visit to the
 * library.
 */
export function useHashView() {
  const hash = useLocationHash()
  const view = viewOf(hash)
  const [discoverHash, setDiscoverHash] = useState('#discover')
  if (view === 'discover' && hash !== '' && hash !== discoverHash) setDiscoverHash(hash)
  const hrefs = useMemo<Record<AppView, string>>(() => ({ discover: discoverHash, library: '#library' }), [discoverHash])

  const setView = useCallback(
    (next: AppView) => {
      if (viewOf(window.location.hash) !== next) window.location.hash = hrefs[next]
    },
    [hrefs],
  )
  return [view, setView, hrefs] as const
}
