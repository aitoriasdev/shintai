import type { GameDetails, GameSort, GameSummary } from '@contracts/game'
import { inject, injectable } from 'tsyringe'
import { WIKIMEDIA_USER_AGENT } from '../http/wikimedia-user-agent'
import { TOKENS, type FetchFn } from '../tokens'
import { parseFacts, sortByRank, toGameSummary, type SparqlRow, type WikiPage } from './wikipedia-mappers'

export const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php'
export const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'
export const SEARCH_PAGE_SIZE = 24

const BASE_PARAMS = { action: 'query', format: 'json', formatversion: '2' } as const

const RETRY_DELAY_MS = 300

/** Network failures, rate limiting and server errors are worth one more try. */
function isTransient(error: UpstreamError): boolean {
  return error.status === null || error.status === 429 || error.status >= 500
}

/** Wikimedia could not be reached or answered with an error. `status` is null for network failures. */
export class UpstreamError extends Error {
  constructor(
    readonly status: number | null,
    url: string,
    options?: { cause?: unknown },
  ) {
    super(`Upstream request failed (${status ?? 'network error'}): ${url}`, options)
    this.name = 'UpstreamError'
  }
}

/** CirrusSearch sorts. Relevance is its default, so it sends no parameter; the year sorts are walked by the service. */
const CIRRUS_SORTS: Partial<Record<GameSort, string>> = { 'title-asc': 'title_natural_asc', 'title-desc': 'title_natural_desc' }

export interface CatalogSearch {
  /** A CirrusSearch query, from `buildSearchQuery`. */
  search: string
  sort?: GameSort
  offset?: number
  limit?: number
  /** Report which of these categories each game is in (`categoriesOf`). */
  categories?: readonly string[]
}

export interface CatalogPage {
  games: GameSummary[]
  /** Offset of the next page, or null when there are no more results. */
  nextOffset: number | null
  /** Game id → the requested `categories` it belongs to. */
  categoriesOf: Map<string, string[]>
}

type Facts = Pick<GameDetails, 'releaseDate' | 'platforms' | 'genres' | 'developers' | 'publishers'>

export interface WikipediaArticle {
  extract: string | null
  coverUrl: string | null
  url: string | null
}

/** Thin client over the Wikipedia Action API and the Wikidata SPARQL endpoint. Keyless. */
@injectable()
export class WikipediaClient {
  constructor(@inject(TOKENS.Fetch) private readonly fetchFn: FetchFn) {}

  private async getJson<T>(base: string, params: Record<string, string | number | undefined>): Promise<T> {
    try {
      return await this.request<T>(base, params)
    } catch (error) {
      if (!(error instanceof UpstreamError) || !isTransient(error)) throw error
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
      return this.request<T>(base, params)
    }
  }

  private async request<T>(base: string, params: Record<string, string | number | undefined>): Promise<T> {
    const url = new URL(base)
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
    }
    let res: Response
    try {
      res = await this.fetchFn(url, {
        headers: { 'User-Agent': WIKIMEDIA_USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      })
    } catch (cause) {
      // DNS failures, connection timeouts, offline machine…
      throw new UpstreamError(null, url.toString(), { cause })
    }
    if (!res.ok) throw new UpstreamError(res.status, url.toString())
    return (await res.json()) as T
  }

  /** One page of a catalogue search. Without text and sort it browses by relevance, notable games first. */
  async searchGames({ search, sort, offset, limit = SEARCH_PAGE_SIZE, categories = [] }: CatalogSearch): Promise<CatalogPage> {
    const data = await this.getJson<{ continue?: { gsroffset?: number }; query?: { pages?: WikiPage[] } }>(WIKIPEDIA_API, {
      ...BASE_PARAMS,
      generator: 'search',
      gsrsearch: search,
      gsrsort: sort ? CIRRUS_SORTS[sort] : undefined,
      gsrlimit: limit,
      gsroffset: offset || undefined,
      prop: categories.length > 0 ? 'pageimages|description|pageprops|categories' : 'pageimages|description|pageprops',
      ppprop: 'wikibase_item',
      piprop: 'thumbnail',
      pithumbsize: 400,
      pilicense: 'any',
      pilimit: limit,
      clcategories: categories.length > 0 ? categories.map((name) => `Category:${name}`).join('|') : undefined,
      cllimit: categories.length > 0 ? 'max' : undefined,
    })
    const pages = sortByRank(data.query?.pages ?? [])
    const games = pages.map(toGameSummary)
    const categoriesOf = new Map(
      pages.map((page, i) => [games[i].id, (page.categories ?? []).map(({ title }) => title.replace(/^Category:/, ''))]),
    )
    return { games, nextOffset: data.continue?.gsroffset ?? null, categoriesOf }
  }

  async getArticle(pageId: number): Promise<WikipediaArticle | null> {
    const data = await this.getJson<{ query?: { pages?: WikiPage[] } }>(WIKIPEDIA_API, {
      ...BASE_PARAMS,
      pageids: pageId,
      prop: 'extracts|pageimages|info',
      exintro: 1,
      explaintext: 1,
      piprop: 'thumbnail',
      pithumbsize: 800,
      pilicense: 'any',
      inprop: 'url',
    })
    const page = data.query?.pages?.[0]
    if (!page || page.missing) return null
    return { extract: page.extract?.trim() || null, coverUrl: page.thumbnail?.source ?? null, url: page.fullurl ?? null }
  }

  /** Release date, platforms, genres, developers and publishers from Wikidata. `qid` must be a validated Q-id. */
  async getFacts(qid: string): Promise<Facts> {
    const query = `SELECT ?kind ?valueLabel ?time ?precision WHERE {
  { VALUES (?kind ?prop) { ("platform" wdt:P400) ("genre" wdt:P136) ("developer" wdt:P178) ("publisher" wdt:P123) }
    wd:${qid} ?prop ?value . }
  UNION
  { wd:${qid} p:P577/psv:P577 [ wikibase:timeValue ?time ; wikibase:timePrecision ?precision ] . BIND("released" AS ?kind) }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". }
}`
    const data = await this.getJson<{ results: { bindings: SparqlRow[] } }>(WIKIDATA_SPARQL, { query, format: 'json' })
    return parseFacts(data.results.bindings)
  }
}
