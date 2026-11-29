import { expect, it } from 'vitest'
import { NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { enGB } from '@/shared/i18n/messages/en-gb'
import { discoverHeading } from './discover-heading'

it('names what the grid shows', () => {
  expect(discoverHeading('', NO_CATALOG_FILTERS, enGB)).toBe('Notable games')
  expect(discoverHeading('', { ...NO_CATALOG_FILTERS, year: 1998 }, enGB)).toBe('Notable games of 1998')
  expect(discoverHeading('', { ...NO_CATALOG_FILTERS, year: 1998, platform: 'n64' }, enGB)).toBe('Filtered games')
  expect(discoverHeading('zelda', { ...NO_CATALOG_FILTERS, genre: 'rpg' }, enGB)).toBe('Results for “zelda”')
})
