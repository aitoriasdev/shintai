import { expect, it } from 'vitest'
import { buildSearchQuery } from './search-query'

it('restricts to game articles and strips syntax-breaking characters', () => {
  expect(buildSearchQuery('  "zelda"\\ ')).toBe('zelda hastemplate:"Infobox video game"')
})

it('requires every filter category, with or without subcategories', () => {
  expect(
    buildSearchQuery('', [
      { category: 'Nintendo Switch games', deep: false },
      { category: 'Role-playing video games', deep: true },
    ]),
  ).toBe('hastemplate:"Infobox video game" incategory:"Nintendo Switch games" deepcat:"Role-playing video games"')
})

it('accepts any of a set of year categories', () => {
  expect(buildSearchQuery('mario', [], ['1998 video games', '1999 video games'])).toBe(
    'mario hastemplate:"Infobox video game" incategory:"1998 video games|1999 video games"',
  )
})
