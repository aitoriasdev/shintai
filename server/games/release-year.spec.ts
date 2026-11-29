import { expect, it } from 'vitest'
import { releaseYear } from './release-year'

const covered = Array.from({ length: 49 }, (_, i) => 1978 + i)

it('takes the earliest year category over the description', () => {
  // Barbie: Vacation Adventure: "1994 video game", first released in 2026.
  expect(releaseYear(1994, ['2026 video games'], covered)).toBe(2026)
  // Deltarune: no year in its description, released in episodes.
  expect(releaseYear(null, ['2026 video games', '2018 video games', '2021 video games'], covered)).toBe(2018)
})

it('falls back to the description without a year category', () => {
  expect(releaseYear(1998, [], covered)).toBe(1998)
  expect(releaseYear(null, ['Upcoming video games'], covered)).toBeNull()
})

it('keeps a description year older than the categories asked for', () => {
  // Categories from 1978 on were checked; a 1972 game re-released in 2012 is still a 1972 game.
  expect(releaseYear(1972, ['2012 video games'], covered)).toBe(1972)
})
