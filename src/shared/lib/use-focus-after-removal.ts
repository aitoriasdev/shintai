import { useCallback, useLayoutEffect, useRef } from 'react'
import { focusFallback } from './focus-fallback'

/**
 * Keeps keyboard focus when a button removes its own item from a list (2.4.3): after the next render, focus moves to
 * the button that took its place, the last one when it was the last, or the page's fallback when none are left.
 * Call `removed(index)` in the click handler, before the change that removes the item.
 */
export function useFocusAfterRemoval<T extends HTMLElement>() {
  const listRef = useRef<T>(null)
  const removedIndex = useRef<number | null>(null)

  useLayoutEffect(() => {
    const index = removedIndex.current
    if (index === null) return
    removedIndex.current = null
    const buttons = listRef.current?.querySelectorAll<HTMLElement>('button') ?? []
    const next = buttons[Math.min(index, buttons.length - 1)]
    if (next) next.focus()
    else focusFallback()?.focus()
  })

  const removed = useCallback((index: number) => {
    removedIndex.current = index
  }, [])

  return { listRef, removed }
}
