import { expect, it } from 'vitest'
import { enGB } from '@/shared/i18n/messages/en-gb'
import { esES } from '@/shared/i18n/messages/es-es'
import { catalogYears, FIRST_YEAR, genreOptions, platformOptions, publisherOptions } from './filter-options'

it('lists release years newest first, down to the first year with games', () => {
  const years = catalogYears(2026)
  expect(years.slice(0, 2)).toEqual([2026, 2025])
  expect(years.at(-1)).toBe(FIRST_YEAR)
})

it('keeps platforms in catalogue order and sorts genres in the interface language', () => {
  expect(platformOptions(enGB).slice(0, 2)).toEqual([
    { value: 'windows', label: 'Windows' },
    { value: 'macos', label: 'macOS' },
  ])
  const genres = genreOptions(esES, 'es-ES').map((option) => option.label)
  expect(genres).toEqual(genres.toSorted((a, b) => a.localeCompare(b, 'es-ES')))
  expect(genres[0]).toBe('Acción y aventura')
})

it('offers every publisher', () => {
  expect(publisherOptions(enGB, 'en-GB')).toHaveLength(Object.keys(enGB.catalogFilters.publishers).length)
})
