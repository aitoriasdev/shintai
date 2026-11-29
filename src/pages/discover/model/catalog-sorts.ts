import type { GameSort } from '@contracts/game'

/** The sort options, in menu order. The contract's `GAME_SORTS`, which the UI can't import as a value. */
export const CATALOG_SORTS = ['relevance', 'title-asc', 'title-desc', 'newest', 'oldest'] as const satisfies readonly GameSort[]

export function isCatalogSort(value: unknown): value is GameSort {
  return (CATALOG_SORTS as readonly unknown[]).includes(value)
}
