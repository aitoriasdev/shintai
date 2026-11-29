import type { CatalogFilters } from '@/entities/game/model/game-search-params'
import type { Messages } from '@/shared/i18n/messages/en-gb'

/** "Results for “zelda”", "Notable games of 1998" (only a year filter), "Filtered games", or "Notable games". */
export function discoverHeading(text: string, filters: CatalogFilters, t: Messages): string {
  if (text) return t.discover.headingResults(text)
  const { year, ...others } = filters
  const otherFilters = Object.values(others).some((value) => value !== null)
  if (otherFilters) return t.discover.headingFiltered
  return year === null ? t.discover.heading : t.discover.headingYear(year)
}
