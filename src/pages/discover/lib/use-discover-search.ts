import { useEffect, useState } from 'react'
import { useDebouncedValue } from '@/shared/lib/use-debounced-value'
import { useDiscoverUrlState } from './use-discover-url-state'

/** How long typing must pause before the search runs and reaches the URL. */
const SEARCH_DELAY_MS = 350

/**
 * The Discover search field's text, kept in the URL as `q` once typing pauses. Starting or clearing a search adds a
 * history entry; editing one replaces it, so the back button skips the keystrokes. A search that arrives through the
 * URL (back button, reload, shared link) fills the field.
 *
 * @param active Whether Discover is the current view. Other views' hashes carry no search, and must not clear it.
 */
export function useDiscoverSearch(active: boolean) {
  const [state, setState] = useDiscoverUrlState()
  const [text, setText] = useState(state.query)
  const settled = useDebouncedValue(text, SEARCH_DELAY_MS)

  // The URL's search changed: show it, unless the field already says it (give or take the spaces being typed).
  const [urlQuery, setUrlQuery] = useState(state.query)
  if (active && state.query !== urlQuery) {
    setUrlQuery(state.query)
    if (state.query !== text.trim()) setText(state.query)
  }

  useEffect(() => {
    const query = settled.trim()
    // Write only once typing has paused (`settled` caught up), and only what the URL doesn't already say.
    if (!active || settled !== text || query === state.query) return
    const startsOrClears = (query === '') !== (state.query === '')
    setState({ ...state, query }, { history: startsOrClears ? 'push' : 'replace' })
  }, [active, settled, text, state, setState])

  return [text, setText] as const
}
