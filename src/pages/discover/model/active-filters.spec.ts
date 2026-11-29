import { expect, it } from 'vitest'
import { NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { enGB } from '@/shared/i18n/messages/en-gb'
import { activeFilters } from './active-filters'

it('labels each filter in use, in drawer order', () => {
  expect(activeFilters({ year: 1998, platform: 'n64', genre: null, publisher: 'nintendo' }, enGB)).toEqual([
    { key: 'year', label: 'Release year: 1998' },
    { key: 'platform', label: 'Platform: Nintendo 64' },
    { key: 'publisher', label: 'Publisher: Nintendo' },
  ])
})

it('is empty without filters', () => {
  expect(activeFilters(NO_CATALOG_FILTERS, enGB)).toEqual([])
})
