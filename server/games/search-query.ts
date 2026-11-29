import type { CategoryFilter } from './catalog-categories'

/** CirrusSearch refuses longer searches ($wgCirrusSearchMaxFullTextQueryLength). */
export const MAX_SEARCH_LENGTH = 300

/** Only English Wikipedia articles that carry a video game infobox (~28k games). */
const GAME_FILTER = 'hastemplate:"Infobox video game"'

function categoryClause({ category, deep }: CategoryFilter): string {
  return `${deep ? 'deepcat' : 'incategory'}:"${category}"`
}

/**
 * The CirrusSearch query for a catalogue page: the text, game articles only, every filter category (all must match)
 * and, when given, a set of year categories of which any may match (`incategory:"2001 video games|2002 video games"`).
 */
export function buildSearchQuery(text: string, filters: readonly CategoryFilter[] = [], anyOfCategories: readonly string[] = []): string {
  // Quotes and backslashes would break the CirrusSearch keyword syntax appended below.
  const cleaned = text.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim()
  return [
    cleaned,
    GAME_FILTER,
    ...filters.map(categoryClause),
    anyOfCategories.length > 0 ? `incategory:"${anyOfCategories.join('|')}"` : null,
  ]
    .filter(Boolean)
    .join(' ')
}
