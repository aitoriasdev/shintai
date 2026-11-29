import type { GameGenre, GamePlatform, GamePublisher, GameSort } from '@contracts/game'
import { type CatalogFilters, DEFAULT_GAME_SORT, NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { enGB } from '@/shared/i18n/messages/en-gb'
import { isCatalogSort } from './catalog-sorts'
import { FIRST_YEAR } from './filter-options'

export interface DiscoverState {
  sort: GameSort
  filters: CatalogFilters
}

export const DEFAULT_DISCOVER_STATE: DiscoverState = { sort: DEFAULT_GAME_SORT, filters: NO_CATALOG_FILTERS }

/** The filter values are the keys of the typed option labels, so they always match the contract. */
const { platforms, genres, publishers } = enGB.catalogFilters
const oneOf =
  <T extends string>(labels: Record<T, string>) =>
  (value: string | null): T | null =>
    value !== null && Object.hasOwn(labels, value) ? (value as T) : null
const asPlatform = oneOf<GamePlatform>(platforms)
const asGenre = oneOf<GameGenre>(genres)
const asPublisher = oneOf<GamePublisher>(publishers)

function asYear(value: string | null): number | null {
  const year = Number(value)
  return value !== null && Number.isInteger(year) && year >= FIRST_YEAR && year <= new Date().getFullYear() ? year : null
}

/**
 * Reads Discover's sort and filters from the URL hash (`#discover?sort=newest&platform=switch&year=2026`), so a view
 * can be bookmarked, shared or reloaded. Anything unknown or malformed is ignored rather than breaking the page.
 */
export function parseDiscoverHash(hash: string): DiscoverState {
  const [view, query = ''] = hash.replace(/^#/, '').split('?')
  if (view !== 'discover' && view !== '') return DEFAULT_DISCOVER_STATE
  const params = new URLSearchParams(query)
  const sort = params.get('sort')
  return {
    sort: isCatalogSort(sort) ? sort : DEFAULT_GAME_SORT,
    filters: {
      year: asYear(params.get('year')),
      platform: asPlatform(params.get('platform')),
      genre: asGenre(params.get('genre')),
      publisher: asPublisher(params.get('publisher')),
    },
  }
}

/** The hash for a Discover state, without the `#`. Defaults are left out: the plain view is just `discover`. */
export function formatDiscoverHash({ sort, filters }: DiscoverState): string {
  const params = new URLSearchParams()
  if (sort !== DEFAULT_GAME_SORT) params.set('sort', sort)
  for (const key of ['year', 'platform', 'genre', 'publisher'] as const) {
    const value = filters[key]
    if (value !== null) params.set(key, String(value))
  }
  const query = params.toString()
  return query ? `discover?${query}` : 'discover'
}
