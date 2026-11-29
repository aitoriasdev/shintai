import type { GameGenre, GamePlatform, GamePublisher, GameSort } from '@contracts/game'

/** Catalogue filters; null means "any". */
export interface CatalogFilters {
  year: number | null
  platform: GamePlatform | null
  genre: GameGenre | null
  publisher: GamePublisher | null
}

export const NO_CATALOG_FILTERS: CatalogFilters = { year: null, platform: null, genre: null, publisher: null }

/** Most notable games first (or the best matches when searching): the order Discover opens with. */
export const DEFAULT_GAME_SORT: GameSort = 'relevance'

export interface GameSearchParams extends CatalogFilters {
  text: string
  sort: GameSort
}
