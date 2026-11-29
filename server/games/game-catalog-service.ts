import type { GameDetails, GameSearchPage, GameSearchQuery } from '@contracts/game'
import { inject, injectable } from 'tsyringe'
import type { AppConfig } from '../config'
import { ProblemError } from '../http/problem'
import { type Clock, TOKENS } from '../tokens'
import { type CategoryFilter, GENRE_CATEGORIES, PLATFORM_CATEGORIES, PUBLISHER_CATEGORIES } from './catalog-categories'
import type { DetailsCache } from './details-cache'
import { releaseYear } from './release-year'
import { formatCursor, parseCursor } from './search-cursor'
import { buildSearchQuery, MAX_SEARCH_LENGTH } from './search-query'
import { walkYears } from './walk-years'
import { type CatalogPage, type CatalogSearch, SEARCH_PAGE_SIZE, WikipediaClient } from './wikipedia-client'
import { isQid } from './wikipedia-mappers'
import { yearCategory, yearSequence } from './year-sequence'

/** Years per combined search in the year walk; more would make the query long and the response big. */
const MAX_YEARS_PER_SEARCH = 10

/** Wikipedia reports membership of at most 50 named categories per request (`clcategories`). */
const MAX_CATEGORY_CHECKS = 50

const EMPTY_FACTS = { releaseDate: null, platforms: [], genres: [], developers: [], publishers: [] }

export class GameNotFoundError extends Error {
  constructor(pageId: number) {
    super(`Game ${pageId} was not found`)
    this.name = 'GameNotFoundError'
  }
}

@injectable()
export class GameCatalogService {
  constructor(
    @inject(WikipediaClient) private readonly wikipedia: WikipediaClient,
    @inject(TOKENS.DetailsCache) private readonly cache: DetailsCache,
    @inject(TOKENS.Config) private readonly config: AppConfig,
    @inject(TOKENS.Clock) private readonly clock: Clock,
  ) {}

  /**
   * One page of the catalogue: searched, filtered by platform, genre, publisher and year, and sorted. Relevance and
   * title sorts are CirrusSearch's own; the year sorts walk the year categories in order (see `walkYears`).
   */
  async search(query: GameSearchQuery): Promise<GameSearchPage> {
    const filters = [
      query.platform && PLATFORM_CATEGORIES[query.platform],
      query.genre && GENRE_CATEGORIES[query.genre],
      query.publisher && PUBLISHER_CATEGORIES[query.publisher],
    ].filter((filter): filter is CategoryFilter => Boolean(filter))

    if (query.sort === 'newest' || query.sort === 'oldest') {
      const currentYear = new Date(this.clock.now()).getUTCFullYear()
      const sequence = yearSequence(query.sort, currentYear, query.year)
      const fits = (count: number, from: number) =>
        buildSearchQuery(query.q, filters, sequence.slice(from, from + count).map(yearCategory)).length <= MAX_SEARCH_LENGTH
      // The longest single year category is "Upcoming video games".
      checkLength(buildSearchQuery(query.q, filters, [yearCategory('upcoming')]))

      const { games, next } = await walkYears({
        sequence,
        start: parseCursor(query.cursor, true),
        pageSize: SEARCH_PAGE_SIZE,
        maxBatch: (from) => {
          let count = 1
          while (count < MAX_YEARS_PER_SEARCH && fits(count + 1, from)) count++
          return count
        },
        search: (years, offset, limit) => {
          const categories = years.map(yearCategory)
          return this.searchPage({ search: buildSearchQuery(query.q, filters, categories), offset, limit }, categories)
        },
        // Upcoming games have no release year category yet (their year, if any, is a planned one).
        belongsTo: (game, year) => (year === 'upcoming' ? game.year === null || game.year > currentYear : game.year === year),
      })
      return { games, nextCursor: formatCursor(next, true) }
    }

    const search = checkLength(buildSearchQuery(query.q, filters, query.year ? [yearCategory(query.year)] : []))
    const { offset } = parseCursor(query.cursor, false)
    const yearFilter = query.year === undefined ? [] : [yearCategory(query.year)]
    const page = await this.searchPage({ search, sort: query.sort, offset }, yearFilter)
    return {
      // "Released in 2026" means first released then: Deltarune (2018) is in "2026 video games" for a later episode.
      games: query.year === undefined ? page.games : page.games.filter((game) => game.year === query.year),
      nextCursor: formatCursor(page.nextOffset === null ? null : { yearIndex: 0, offset: page.nextOffset }, false),
    }
  }

  /**
   * One search, with each game's year set from its Wikipedia year categories (see `releaseYear`), so cards agree
   * with the year filter and the year sorts. It asks which of the `walkCategories` (a year-walk batch, which it
   * groups by) and of the most recent years each game is in: Wikipedia answers for up to 50 categories.
   */
  private async searchPage(params: Omit<CatalogSearch, 'categories'>, walkCategories: readonly string[] = []): Promise<CatalogPage> {
    const currentYear = new Date(this.clock.now()).getUTCFullYear()
    const recentYears = Array.from({ length: MAX_CATEGORY_CHECKS }, (_, i) => yearCategory(currentYear - i))
    const categories = [...new Set([...walkCategories, ...recentYears])].slice(0, MAX_CATEGORY_CHECKS)
    const coveredYears = categories.flatMap((name) => (/^\d{4}/.test(name) ? [Number(name.slice(0, 4))] : []))

    const page = await this.wikipedia.searchGames({ ...params, categories })
    const games = page.games.map((game) => ({ ...game, year: releaseYear(game.year, page.categoriesOf.get(game.id) ?? [], coveredYears) }))
    return { ...page, games }
  }

  /**
   * Wikipedia intro + large cover, enriched with Wikidata facts when a Q-id is known.
   * Only complete results (article + Wikidata facts) are cached in SQLite.
   */
  async getDetails(pageId: number, qid?: string): Promise<GameDetails> {
    const cached = this.cache.get(pageId, this.config.detailsTtlMs)
    if (cached) return cached

    const [article, facts] = await Promise.all([
      this.wikipedia.getArticle(pageId),
      // Facts are a best-effort enrichment: never fail the request because of Wikidata.
      qid && isQid(qid) ? this.wikipedia.getFacts(qid).catch(() => null) : Promise.resolve(null),
    ])
    if (!article) throw new GameNotFoundError(pageId)

    const details: GameDetails = {
      extract: article.extract,
      coverUrl: article.coverUrl,
      wikipediaUrl: article.url ?? `https://en.wikipedia.org/?curid=${pageId}`,
      ...(facts ?? EMPTY_FACTS),
    }
    // Without facts (no Q-id given, or Wikidata failed) the result is partial: don't cache it, so a
    // later request with a Q-id, or after Wikidata recovers, gets the full details.
    if (facts) this.cache.set(pageId, details)
    return details
  }
}

/** With every filter set, a long search text can push the query past what Wikipedia accepts. */
function checkLength(search: string): string {
  if (search.length <= MAX_SEARCH_LENGTH) return search
  const detail = 'Too long with these filters: shorten the search text or remove a filter'
  throw new ProblemError('validation-failed', { detail: `q: ${detail}`, errors: [{ parameter: 'q', detail }] })
}
