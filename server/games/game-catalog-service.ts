import type { GameDetails, GameSearchPage, GameSearchQuery } from '@contracts/game'
import { inject, injectable } from 'tsyringe'
import type { AppConfig } from '../config'
import { ProblemError } from '../http/problem'
import { type Clock, TOKENS } from '../tokens'
import { type CategoryFilter, GENRE_CATEGORIES, PLATFORM_CATEGORIES, PUBLISHER_CATEGORIES } from './catalog-categories'
import type { DetailsCache } from './details-cache'
import { formatCursor, parseCursor } from './search-cursor'
import { buildSearchQuery, MAX_SEARCH_LENGTH } from './search-query'
import { walkYears } from './walk-years'
import { SEARCH_PAGE_SIZE, WikipediaClient } from './wikipedia-client'
import { isQid } from './wikipedia-mappers'
import { yearCategory, yearSequence } from './year-sequence'

/** Years per combined search in the year walk; more would make the query long and the response big. */
const MAX_YEARS_PER_SEARCH = 10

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
          return this.wikipedia.searchGames({
            search: buildSearchQuery(query.q, filters, categories),
            offset,
            limit,
            categories: years.length > 1 ? categories : [],
          })
        },
      })
      return { games, nextCursor: formatCursor(next, true) }
    }

    const search = checkLength(buildSearchQuery(query.q, filters, query.year ? [yearCategory(query.year)] : []))
    const { offset } = parseCursor(query.cursor, false)
    const page = await this.wikipedia.searchGames({ search, sort: query.sort, offset })
    return {
      games: page.games,
      nextCursor: formatCursor(page.nextOffset === null ? null : { yearIndex: 0, offset: page.nextOffset }, false),
    }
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
