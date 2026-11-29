import type { GameSummary } from '@contracts/game'
import type { SearchCursor } from './search-cursor'
import type { CatalogPage } from './wikipedia-client'
import { yearCategory, type YearKey } from './year-sequence'

/** The most games one search returns: a batch of years with more than this is walked one year at a time. */
export const YEAR_BATCH_LIMIT = 50

export interface YearWalk {
  sequence: readonly YearKey[]
  start: SearchCursor
  pageSize: number
  /** How many years, from this position, fit in one search (the query length is capped). */
  maxBatch: (yearIndex: number) => number
  /** Searches any of these years from `offset`, reporting each game's year categories. */
  search: (years: readonly YearKey[], offset: number, limit: number) => Promise<CatalogPage>
  /**
   * Whether a game found under a year belongs there. A game is in the category of every year it had a release in
   * (Deltarune: 2018, 2021, 2025, 2026), but the walk lists it once, under its first release year.
   */
  belongsTo: (game: GameSummary, year: YearKey) => boolean
  /** Upper bound on searches per page; a page that hits it is returned short, with a cursor to continue. */
  maxRequests?: number
}

/**
 * Fills one page of a year-sorted catalogue by walking year categories in order, each by relevance.
 *
 * Sparse stretches (the 1950s, or any years once filters narrow the catalogue) would cost one search per year, so the
 * walk first tries several years in one search: when the whole batch fits in one response, it groups the games by
 * year locally. A batch with more games than that falls back to one year at a time from there on.
 */
export async function walkYears({ sequence, start, pageSize, maxBatch, search, belongsTo, maxRequests = 8 }: YearWalk) {
  const games: GameSummary[] = []
  let { yearIndex, offset } = start
  let requests = 0
  let tryBatch = true

  while (games.length < pageSize && yearIndex < sequence.length && requests < maxRequests) {
    const span = offset === 0 && tryBatch ? Math.min(maxBatch(yearIndex), sequence.length - yearIndex) : 1

    if (span > 1) {
      const years = sequence.slice(yearIndex, yearIndex + span)
      requests++
      const page = await search(years, 0, YEAR_BATCH_LIMIT)
      if (page.nextOffset === null) {
        const groups = groupByYear(page, years, belongsTo)
        for (const [i, group] of groups.entries()) {
          const take = Math.min(group.length, pageSize - games.length)
          games.push(...group.slice(0, take))
          if (take < group.length) return { games, next: { yearIndex: yearIndex + i, offset: take } }
        }
        yearIndex += span
        continue
      }
      tryBatch = false
    }

    requests++
    const year = sequence[yearIndex]
    const page = await search([year], offset, pageSize - games.length)
    games.push(...page.games.filter((game) => belongsTo(game, year)))
    if (page.nextOffset !== null) {
      offset = page.nextOffset
    } else {
      yearIndex++
      offset = 0
    }
  }

  return { games, next: yearIndex < sequence.length ? { yearIndex, offset } : null }
}

/** Each game goes to the year of `years` it belongs to, keeping the search rank; games of other years are dropped. */
function groupByYear(page: CatalogPage, years: readonly YearKey[], belongsTo: YearWalk['belongsTo']): GameSummary[][] {
  const names = years.map(yearCategory)
  const groups = years.map((): GameSummary[] => [])
  for (const game of page.games) {
    const categories = page.categoriesOf.get(game.id) ?? []
    const index = years.findIndex((year, i) => categories.includes(names[i]) && belongsTo(game, year))
    if (index >= 0) groups[index].push(game)
  }
  return groups
}
