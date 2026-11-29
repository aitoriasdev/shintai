import type { GameSort } from '@contracts/game'

/** A Wikipedia year category ("1998 video games"), or "Upcoming video games" for games without a release yet. */
export type YearKey = number | 'upcoming'

/** The earliest year category with games ("1950 video games": Bertie the Brain). */
export const FIRST_CATALOGUE_YEAR = 1950

export function yearCategory(key: YearKey): string {
  return key === 'upcoming' ? 'Upcoming video games' : `${key} video games`
}

/**
 * The year categories to walk, in order, for the year sorts: newest first starts with upcoming games, oldest first
 * ends with them. A year filter narrows the walk to that year.
 */
export function yearSequence(sort: Extract<GameSort, 'newest' | 'oldest'>, currentYear: number, onlyYear?: number): YearKey[] {
  if (onlyYear !== undefined) return [onlyYear]
  const years = Array.from({ length: currentYear - FIRST_CATALOGUE_YEAR + 1 }, (_, i) => FIRST_CATALOGUE_YEAR + i)
  return sort === 'oldest' ? [...years, 'upcoming'] : ['upcoming', ...years.reverse()]
}
