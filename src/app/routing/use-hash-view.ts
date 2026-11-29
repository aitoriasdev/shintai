import { useCallback } from 'react'
import { useLocationHash } from '@/shared/lib/use-location-hash'
import type { AppView } from '@/widgets/app-header/model/app-view'

/** The view is the hash up to any `?`: `#library`, or `#discover?sort=newest` (the rest is the view's own state). */
function viewOf(hash: string): AppView {
  return hash.split('?')[0] === '#library' ? 'library' : 'discover'
}

/** Current view, mirrored in the URL hash so reloads and the back button keep working. */
export function useHashView() {
  const view = viewOf(useLocationHash())
  const setView = useCallback((next: AppView) => {
    if (viewOf(window.location.hash) !== next) window.location.hash = next
  }, [])
  return [view, setView] as const
}
