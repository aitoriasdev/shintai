import { gameSearchQuerySchema } from '@contracts/game'
import { describe, expect, it, vi } from 'vitest'
import { ProblemError } from '../http/problem'
import { createTestContainer } from '../testing/create-test-container'
import { GameCatalogService, GameNotFoundError } from './game-catalog-service'

const article = {
  query: { pages: [{ pageid: 10, title: 'Celeste (video game)', extract: 'Intro.', fullurl: 'https://en.wikipedia.org/wiki/Celeste' }] },
}
const facts = { results: { bindings: [{ kind: { value: 'platform' }, valueLabel: { value: 'PC' } }] } }

function setup(handler: (url: URL) => Response | Promise<Response>) {
  const fetchFn = vi.fn(async (input: string | URL | Request) => handler(new URL(String(input))))
  const { container, clock } = createTestContainer({ fetch: fetchFn as typeof fetch })
  return { service: container.resolve(GameCatalogService), fetchFn, clock }
}

describe('GameCatalogService.getDetails', () => {
  it('merges the article with Wikidata facts and caches the result', async () => {
    const { service, fetchFn } = setup((url) => Response.json(url.hostname.includes('wikidata') ? facts : article))

    const details = await service.getDetails(10, 'Q1')
    expect(details).toEqual({
      extract: 'Intro.',
      coverUrl: null,
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Celeste',
      releaseDate: null,
      platforms: ['PC'],
      genres: [],
      developers: [],
      publishers: [],
    })

    await service.getDetails(10, 'Q1')
    expect(fetchFn).toHaveBeenCalledTimes(2) // second call served from SQLite
  })

  it('refetches once the cache entry is stale', async () => {
    const { service, fetchFn, clock } = setup((url) => Response.json(url.hostname.includes('wikidata') ? facts : article))
    await service.getDetails(10, 'Q1')
    clock.advance(31 * 24 * 60 * 60 * 1000)
    await service.getDetails(10, 'Q1')
    expect(fetchFn).toHaveBeenCalledTimes(4)
  })

  it('still resolves without caching when Wikidata fails', async () => {
    const { service, fetchFn } = setup((url) =>
      url.hostname.includes('wikidata') ? new Response('', { status: 500 }) : Response.json(article),
    )
    const details = await service.getDetails(10, 'Q1')
    expect(details.extract).toBe('Intro.')
    expect(details.platforms).toEqual([])
    await service.getDetails(10, 'Q1')
    expect(fetchFn).toHaveBeenCalledTimes(6) // article + Wikidata (retried once), twice: partial results are not cached
  })

  it('does not let a request without a Q-id hide the facts from later requests', async () => {
    const { service, fetchFn } = setup((url) => Response.json(url.hostname.includes('wikidata') ? facts : article))
    expect((await service.getDetails(10)).platforms).toEqual([])
    expect((await service.getDetails(10, 'Q1')).platforms).toEqual(['PC'])
    expect(fetchFn).toHaveBeenCalledTimes(3)
  })

  it('skips Wikidata without a valid Q-id', async () => {
    const { service, fetchFn } = setup(() => Response.json(article))
    await service.getDetails(10, 'not-a-qid')
    expect(fetchFn).toHaveBeenCalledOnce()
  })

  it('throws GameNotFoundError for missing articles', async () => {
    const { service } = setup(() => Response.json({ query: { pages: [{ pageid: 0, title: 'x', missing: true }] } }))
    await expect(service.getDetails(999)).rejects.toBeInstanceOf(GameNotFoundError)
  })
})

const page = (titles: string[], categories: string[] = [], next?: number) =>
  Response.json({
    ...(next === undefined ? {} : { continue: { gsroffset: next } }),
    query: {
      pages: titles.map((title, i) => ({
        pageid: i + 1,
        title,
        index: i + 1,
        categories: categories.map((name) => ({ title: `Category:${name}` })),
      })),
    },
  })

const query = (params: Record<string, string>) => gameSearchQuerySchema.parse(params)

describe('GameCatalogService.search', () => {
  it('filters by platform, genre and publisher categories and sorts by title', async () => {
    const { service, fetchFn } = setup(() => page(['A'], [], 24))

    const result = await service.search(query({ platform: 'switch', genre: 'rpg', publisher: 'nintendo', sort: 'title-asc', year: '2017' }))

    expect(result.nextCursor).toBe('24')
    const params = new URL(String(fetchFn.mock.calls[0][0])).searchParams
    expect(params.get('gsrsort')).toBe('title_natural_asc')
    expect(params.get('gsrsearch')).toBe(
      'hastemplate:"Infobox video game" incategory:"Nintendo Switch games" deepcat:"Role-playing video games" incategory:"Nintendo games" incategory:"2017 video games"',
    )
  })

  it('dates each game by its earliest year category, which the year filter also uses', async () => {
    // Barbie: Vacation Adventure: "1994 video game" in its description, first released in 2026.
    const { service, fetchFn } = setup(() =>
      Response.json({
        query: {
          pages: [
            {
              pageid: 1,
              title: 'Barbie: Vacation Adventure',
              index: 1,
              description: '1994 video game',
              categories: [{ title: 'Category:2026 video games' }],
            },
            {
              pageid: 2,
              title: 'GTA VI',
              index: 2,
              description: 'Upcoming video game',
              categories: [{ title: 'Category:2026 video games' }],
            },
            {
              pageid: 3,
              title: 'Deltarune',
              index: 3,
              description: 'Episodic video game',
              categories: [{ title: 'Category:2018 video games' }, { title: 'Category:2026 video games' }],
            },
          ],
        },
      }),
    )

    const browsing = await service.search(query({}))
    expect(browsing.games.map((game) => [game.title, game.year])).toEqual([
      ['Barbie: Vacation Adventure', 2026],
      ['GTA VI', 2026],
      ['Deltarune', 2018],
    ])

    // Deltarune is in "2026 video games" for a later episode, but was first released in 2018.
    const of2026 = await service.search(query({ year: '2026' }))
    expect(of2026.games.map((game) => game.title)).toEqual(['Barbie: Vacation Adventure', 'GTA VI'])
    const checked = new URL(String(fetchFn.mock.calls[0][0])).searchParams.get('clcategories')?.split('|') ?? []
    expect(checked).toHaveLength(50)
    expect(checked.slice(0, 2)).toEqual(['Category:2026 video games', 'Category:2025 video games'])
  })

  it('continues from a cursor', async () => {
    const { service, fetchFn } = setup(() => page(['A']))
    expect((await service.search(query({ cursor: '48' }))).nextCursor).toBeNull()
    expect(new URL(String(fetchFn.mock.calls[0][0])).searchParams.get('gsroffset')).toBe('48')
  })

  it('walks year categories for the year sorts, starting with upcoming games for "newest"', async () => {
    const { service, fetchFn } = setup((url) => {
      const search = url.searchParams.get('gsrsearch') ?? ''
      // The first combined search (upcoming + the latest years) has more games than one response holds.
      if (search.includes('|')) return page(['Many'], [], 50)
      return search.includes('Upcoming')
        ? page(
            Array.from({ length: 24 }, (_, i) => `Soon ${i}`),
            [],
            24,
          )
        : page([])
    })

    const result = await service.search(query({ sort: 'newest' }))

    expect(result.games).toHaveLength(24)
    expect(result.nextCursor).toBe('0.24')
    const searches = fetchFn.mock.calls.map(([url]) => new URL(String(url)).searchParams.get('gsrsearch'))
    expect(searches[0]).toContain('incategory:"Upcoming video games|2026 video games|2025 video games')
    expect(searches[1]).toBe('hastemplate:"Infobox video game" incategory:"Upcoming video games"')
  })

  it('refuses a cursor from another sort, and a query too long for Wikipedia', async () => {
    const { service, fetchFn } = setup(() => page([]))
    await expect(service.search(query({ sort: 'newest', cursor: '48' }))).rejects.toBeInstanceOf(ProblemError)
    await expect(
      service.search(query({ q: 'x'.repeat(100), platform: 'snes', genre: 'mmorpg', publisher: 'sony', sort: 'oldest' })),
    ).rejects.toMatchObject({ slug: 'validation-failed' })
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
