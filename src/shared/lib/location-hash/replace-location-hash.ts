/**
 * Changes the URL hash without adding a history entry, so the back button skips it. `history.replaceState` fires no
 * `hashchange`, so this sends one for `useLocationHash`.
 */
export function replaceLocationHash(hash: string) {
  const oldURL = window.location.href
  window.history.replaceState(window.history.state, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }))
}
