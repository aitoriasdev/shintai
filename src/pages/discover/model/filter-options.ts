import type { GameGenre, GamePlatform, GamePublisher } from '@contracts/game'
import type { Messages } from '@/shared/i18n/messages/en-gb'

export interface FilterOption<T> {
  value: T
  label: string
}

/** The earliest year the catalogue API accepts, and the earliest year category with games. */
export const FIRST_YEAR = 1950

/** Release years, newest first. */
export function catalogYears(currentYear: number): number[] {
  return Array.from({ length: currentYear - FIRST_YEAR + 1 }, (_, i) => currentYear - i)
}

/** Platforms in the catalogue's own order: PC, then consoles by family and generation, then mobile and home computers. */
export function platformOptions(t: Messages): FilterOption<GamePlatform>[] {
  return toOptions(t.catalogFilters.platforms)
}

/** Genres and publishers alphabetically, in the interface language. */
export function genreOptions(t: Messages, locale: string): FilterOption<GameGenre>[] {
  return byLabel(toOptions(t.catalogFilters.genres), locale)
}

export function publisherOptions(t: Messages, locale: string): FilterOption<GamePublisher>[] {
  return byLabel(toOptions(t.catalogFilters.publishers), locale)
}

function toOptions<T extends string>(labels: Record<T, string>): FilterOption<T>[] {
  return (Object.entries(labels) as Array<[T, string]>).map(([value, label]) => ({ value, label }))
}

function byLabel<T>(options: FilterOption<T>[], locale: string): FilterOption<T>[] {
  return options.toSorted((a, b) => a.label.localeCompare(b.label, locale))
}
