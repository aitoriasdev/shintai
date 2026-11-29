import type { GameSummary } from '@contracts/game'
import { expect, it, vi } from 'vitest'
import type { CatalogPage } from './wikipedia-client'
import { walkYears } from './walk-years'
import { yearCategory, type YearKey } from './year-sequence'

const game = (id: number, year: YearKey): GameSummary & { year: number | null } => ({
  id: `Q${id}`,
  pageId: id,
  title: `Game ${id}`,
  wikiTitle: `Game ${id}`,
  description: null,
  coverUrl: null,
  year: year === 'upcoming' ? null : year,
})

/** A fake catalogue: games per year, in relevance order. Searches honour offset and limit like CirrusSearch. */
function catalogue(byYear: Partial<Record<string, number>>) {
  let next = 1
  const all = Object.entries(byYear).flatMap(([year, count]) =>
    Array.from({ length: count ?? 0 }, () => ({ game: game(next++, year === 'upcoming' ? 'upcoming' : Number(year)), year })),
  )
  return vi.fn(async (years: readonly YearKey[], offset: number, limit: number): Promise<CatalogPage> => {
    const wanted = years.map(String)
    const hits = all.filter((entry) => wanted.includes(entry.year))
    // Batches come back interleaved, as relevance would mix years.
    const ordered = years.length > 1 ? [...hits].reverse() : hits
    const slice = ordered.slice(offset, offset + limit)
    return {
      games: slice.map((entry) => entry.game),
      nextOffset: offset + limit < hits.length ? offset + limit : null,
      categoriesOf: new Map(
        slice.map((entry) => [entry.game.id, [yearCategory(entry.year === 'upcoming' ? 'upcoming' : Number(entry.year))]]),
      ),
    }
  })
}

const years = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

const belongsTo = (game: GameSummary, year: YearKey) => (year === 'upcoming' ? game.year === null : game.year === year)

it('groups a sparse stretch of years fetched in one search, in year order', async () => {
  const search = catalogue({ 1950: 1, 1958: 1, 1962: 2 })
  const result = await walkYears({
    sequence: years(1950, 1965),
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 10,
    search,
    belongsTo,
  })

  expect(result.games.map((g) => g.year)).toEqual([1950, 1958, 1962, 1962])
  expect(result.next).toBeNull()
  expect(search).toHaveBeenCalledTimes(2) // 1950–1959, then 1960–1965
})

it('walks dense years one at a time and resumes mid-year', async () => {
  const search = catalogue({ 2000: 30, 2001: 30 })
  const first = await walkYears({
    sequence: [2000, 2001],
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 10,
    search,
    belongsTo,
  })
  expect(first.games.every((g) => g.year === 2000)).toBe(true)
  expect(first.games).toHaveLength(24)
  expect(first.next).toEqual({ yearIndex: 0, offset: 24 })

  const second = await walkYears({ sequence: [2000, 2001], start: first.next!, pageSize: 24, maxBatch: () => 10, search, belongsTo })
  expect(second.games.map((g) => g.year)).toEqual([...Array(6).fill(2000), ...Array(18).fill(2001)])
  expect(second.next).toEqual({ yearIndex: 1, offset: 18 })
})

it('stops a batch mid-year when the page fills, and continues there', async () => {
  const search = catalogue({ 1980: 20, 1981: 10 })
  const first = await walkYears({
    sequence: [1980, 1981],
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 2,
    search,
    belongsTo,
  })
  expect(first.games.map((g) => g.year)).toEqual([...Array(20).fill(1980), ...Array(4).fill(1981)])
  expect(first.next).toEqual({ yearIndex: 1, offset: 4 })
})

it('returns a short page with a cursor when it reaches the search limit', async () => {
  const search = catalogue({})
  const result = await walkYears({
    sequence: years(1950, 2026),
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 1,
    search,
    belongsTo,
    maxRequests: 3,
  })
  expect(result.games).toEqual([])
  expect(result.next).toEqual({ yearIndex: 3, offset: 0 })
})

it('puts upcoming games where the sequence says', async () => {
  const search = catalogue({ upcoming: 2, 2026: 1 })
  const result = await walkYears({
    sequence: ['upcoming', 2026],
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 2,
    search,
    belongsTo,
  })
  expect(result.games.map((g) => g.year)).toEqual([null, null, 2026])
})

it('lists a game released in several years once, under its first year', async () => {
  const deltarune = game(99, 2018)
  const search = vi.fn(async (searched: readonly YearKey[]): Promise<CatalogPage> => ({
    games: [deltarune],
    nextOffset: null,
    categoriesOf: new Map([
      [deltarune.id, ['2026 video games', '2018 video games'].filter((name) => searched.map(yearCategory).includes(name))],
    ]),
  }))

  const batched = await walkYears({
    sequence: [2026, 2025, 2018],
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 3,
    search,
    belongsTo,
  })
  expect(batched.games).toEqual([deltarune])

  const yearByYear = await walkYears({
    sequence: [2026, 2025, 2018],
    start: { yearIndex: 0, offset: 0 },
    pageSize: 24,
    maxBatch: () => 1,
    search,
    belongsTo,
  })
  expect(yearByYear.games).toEqual([deltarune])
  expect(search).toHaveBeenCalledTimes(4)
})
