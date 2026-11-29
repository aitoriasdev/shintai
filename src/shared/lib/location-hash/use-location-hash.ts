import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The URL hash (`#discover?sort=newest`), updated on every change, including the back and forward buttons. */
export function useLocationHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash)
}
