import { expect, it } from 'vitest'
import { DEFAULT_DISCOVER_STATE, formatDiscoverHash, parseDiscoverHash } from './discover-url'

const state = {
  sort: 'newest' as const,
  filters: { year: 2020, platform: 'switch' as const, genre: 'rpg' as const, publisher: 'nintendo' as const },
}

it('writes the sort and filters in use, and reads them back', () => {
  const hash = formatDiscoverHash(state)
  expect(hash).toBe('discover?sort=newest&year=2020&platform=switch&genre=rpg&publisher=nintendo')
  expect(parseDiscoverHash(`#${hash}`)).toEqual(state)
})

it('leaves defaults out', () => {
  expect(formatDiscoverHash(DEFAULT_DISCOVER_STATE)).toBe('discover')
  expect(parseDiscoverHash('')).toEqual(DEFAULT_DISCOVER_STATE)
  expect(parseDiscoverHash('#discover')).toEqual(DEFAULT_DISCOVER_STATE)
})

it('ignores unknown or malformed values', () => {
  expect(parseDiscoverHash('#discover?sort=random&year=1066&platform=gameboy-color&genre=toString&publisher=')).toEqual(
    DEFAULT_DISCOVER_STATE,
  )
  expect(parseDiscoverHash('#discover?year=2020.5').filters.year).toBeNull()
})

it('belongs to the Discover view only', () => {
  expect(parseDiscoverHash('#library?sort=newest')).toEqual(DEFAULT_DISCOVER_STATE)
})
