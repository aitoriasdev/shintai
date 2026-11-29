const YEAR_CATEGORY = /^(\d{4}) video games$/

/**
 * A game's first release year, as the catalogue's year filter and year sorts see it: the earliest of its Wikipedia
 * year categories ("1994 video games"). The short description's year ("1994 video game") is only a fallback, because
 * it can name a planned year: Barbie: Vacation Adventure was due in 1994 but first released in 2026.
 *
 * `categories` are the year categories found on the article, out of the `coveredYears` that were asked for. A
 * description year before every covered year can't have been checked against categories, so the earlier one wins.
 */
export function releaseYear(descriptionYear: number | null, categories: readonly string[], coveredYears: readonly number[]): number | null {
  const years = categories.flatMap((name) => {
    const match = YEAR_CATEGORY.exec(name)
    return match ? [Number(match[1])] : []
  })
  if (years.length === 0) return descriptionYear
  const earliest = Math.min(...years)
  const firstCovered = Math.min(...coveredYears)
  return descriptionYear !== null && descriptionYear < firstCovered && descriptionYear < earliest ? descriptionYear : earliest
}
