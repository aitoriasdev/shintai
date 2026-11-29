import { expect, it } from 'vitest'
import { FIRST_CATALOGUE_YEAR, yearCategory, yearSequence } from './year-sequence'

it('walks from upcoming games back to the first year for "newest"', () => {
  const sequence = yearSequence('newest', 2026)
  expect(sequence.slice(0, 3)).toEqual(['upcoming', 2026, 2025])
  expect(sequence.at(-1)).toBe(FIRST_CATALOGUE_YEAR)
  expect(sequence).toHaveLength(2026 - FIRST_CATALOGUE_YEAR + 2)
})

it('walks from the first year to upcoming games for "oldest"', () => {
  const sequence = yearSequence('oldest', 2026)
  expect(sequence.slice(0, 2)).toEqual([FIRST_CATALOGUE_YEAR, FIRST_CATALOGUE_YEAR + 1])
  expect(sequence.slice(-2)).toEqual([2026, 'upcoming'])
})

it('narrows to one year when filtered by year', () => {
  expect(yearSequence('newest', 2026, 1998)).toEqual([1998])
})

it('names the Wikipedia category of each year', () => {
  expect(yearCategory(1998)).toBe('1998 video games')
  expect(yearCategory('upcoming')).toBe('Upcoming video games')
})
