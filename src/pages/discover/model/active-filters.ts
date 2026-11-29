import type { CatalogFilters } from '@/entities/game/model/game-search-params'
import type { Messages } from '@/shared/i18n/messages/en-gb'

export interface ActiveFilter {
  key: keyof CatalogFilters
  /** "Platform: Nintendo Switch" */
  label: string
}

/** The filters in use, labelled for chips and announcements, in the order the drawer shows them. */
export function activeFilters(filters: CatalogFilters, t: Messages): ActiveFilter[] {
  const f = t.catalogFilters
  const entries: Array<[keyof CatalogFilters, string, string | null]> = [
    ['year', f.year, filters.year === null ? null : String(filters.year)],
    ['platform', f.platform, filters.platform && f.platforms[filters.platform]],
    ['genre', f.genre, filters.genre && f.genres[filters.genre]],
    ['publisher', f.publisher, filters.publisher && f.publishers[filters.publisher]],
  ]
  return entries.flatMap(([key, name, value]) => (value === null ? [] : [{ key, label: `${name}: ${value}` }]))
}
