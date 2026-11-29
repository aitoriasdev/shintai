import { expect, it } from 'vitest'
import { DEFAULT_DISCOVER_STATE, formatDiscoverHash, parseDiscoverHash } from './discover-url'

const state = {
  query: 'final fantasy',
  sort: 'newest' as const,
  filters: { year: 2020, platform: 'switch' as const, genre: 'rpg' as const, publisher: 'nintendo' as const },
}

it('writes the search, sort and filters in use, and reads them back', () => {
  const hash = formatDiscoverHash(state)
  expect(hash).toBe('discover?q=final+fantasy&sort=newest&year=2020&platform=switch&genre=rpg&publisher=nintendo')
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

it('trims the search text and keeps it within the API limit', () => {
  expect(parseDiscoverHash('#discover?q=%20%20zelda%20').query).toBe('zelda')
  expect(parseDiscoverHash(`#discover?q=${'a'.repeat(150)}`).query).toHaveLength(100)
  expect(parseDiscoverHash('#discover?q=who?&sort=newest')).toMatchObject({ query: 'who?', sort: 'newest' })
})

it('belongs to the Discover view only', () => {
  expect(parseDiscoverHash('#library?sort=newest')).toEqual(DEFAULT_DISCOVER_STATE)
})
