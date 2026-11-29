import { describe, expect, it, vi } from 'vitest'
import { UpstreamError, WikipediaClient } from './wikipedia-client'

function clientWith(handler: (url: URL) => Response) {
  const fetchFn = vi.fn(async (input: string | URL | Request) => handler(new URL(String(input))))
  return { client: new WikipediaClient(fetchFn as typeof fetch), fetchFn }
}

describe('WikipediaClient', () => {
  it('searchGames maps ranked pages and exposes the next offset', async () => {
    const { client, fetchFn } = clientWith(() =>
      Response.json({
        continue: { gsroffset: 24 },
        query: {
          pages: [
            { pageid: 2, title: 'B', index: 2 },
            { pageid: 1, title: 'A', index: 1, pageprops: { wikibase_item: 'Q9' } },
          ],
        },
      }),
    )

    const page = await client.searchGames({ search: 'a hastemplate:"Infobox video game"', offset: 0 })

    expect(page.games.map((g) => g.id)).toEqual(['Q9', 'enwiki:2'])
    expect(page.nextOffset).toBe(24)
    const url = new URL(String(fetchFn.mock.calls[0][0]))
    expect(url.searchParams.get('gsrsearch')).toBe('a hastemplate:"Infobox video game"')
    expect(url.searchParams.has('gsroffset')).toBe(false)
  })

  it('searchGames sorts by title and reports the requested categories of each game', async () => {
    const { client, fetchFn } = clientWith(() =>
      Response.json({
        query: {
          pages: [
            { pageid: 1, title: 'A', index: 1, categories: [{ title: 'Category:1998 video games' }] },
            { pageid: 2, title: 'B', index: 2 },
          ],
        },
      }),
    )

    const page = await client.searchGames({
      search: 'q',
      sort: 'title-desc',
      limit: 50,
      categories: ['1998 video games', '1999 video games'],
    })

    expect(page.categoriesOf).toEqual(
      new Map([
        ['enwiki:1', ['1998 video games']],
        ['enwiki:2', []],
      ]),
    )
    const params = new URL(String(fetchFn.mock.calls[0][0])).searchParams
    expect(params.get('gsrsort')).toBe('title_natural_desc')
    expect(params.get('gsrlimit')).toBe('50')
    expect(params.get('prop')).toContain('categories')
    expect(params.get('clcategories')).toBe('Category:1998 video games|Category:1999 video games')
  })

  it('searchGames sends no sort for relevance, CirrusSearch’s default', async () => {
    const { client, fetchFn } = clientWith(() => Response.json({ batchcomplete: true }))
    await client.searchGames({ search: 'q', sort: 'relevance' })
    const params = new URL(String(fetchFn.mock.calls[0][0])).searchParams
    expect(params.has('gsrsort')).toBe(false)
    expect(params.has('clcategories')).toBe(false)
  })

  it('searchGames handles empty results', async () => {
    const { client } = clientWith(() => Response.json({ batchcomplete: true }))
    await expect(client.searchGames({ search: 'zzzz' })).resolves.toEqual({ games: [], nextOffset: null, categoriesOf: new Map() })
  })

  it('getArticle returns null for missing pages', async () => {
    const { client } = clientWith(() => Response.json({ query: { pages: [{ pageid: 0, title: 'x', missing: true }] } }))
    await expect(client.getArticle(123)).resolves.toBeNull()
  })

  it('getFacts queries Wikidata for the given item', async () => {
    const { client, fetchFn } = clientWith(() =>
      Response.json({ results: { bindings: [{ kind: { value: 'platform' }, valueLabel: { value: 'PC' } }] } }),
    )
    const facts = await client.getFacts('Q42')
    expect(facts.platforms).toEqual(['PC'])
    expect(new URL(String(fetchFn.mock.calls[0][0])).searchParams.get('query')).toContain('wd:Q42 ?prop ?value')
  })

  it('wraps network failures in UpstreamError', async () => {
    const fetchFn = vi.fn(async () => {
      throw new TypeError('fetch failed')
    })
    const error = await new WikipediaClient(fetchFn as typeof fetch).searchGames({ search: 'a' }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(UpstreamError)
    expect(error).toMatchObject({ status: null })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('throws UpstreamError after retrying transient failures once', async () => {
    const { client, fetchFn } = clientWith(() => new Response('busy', { status: 503 }))
    await expect(client.searchGames({ search: 'a' })).rejects.toBeInstanceOf(UpstreamError)
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('recovers when the retry succeeds', async () => {
    let calls = 0
    const { client } = clientWith(() => (++calls === 1 ? new Response('', { status: 429 }) : Response.json({ batchcomplete: true })))
    await expect(client.searchGames({ search: 'a' })).resolves.toEqual({ games: [], nextOffset: null, categoriesOf: new Map() })
  })

  it('does not retry client errors', async () => {
    const { client, fetchFn } = clientWith(() => new Response('bad', { status: 400 }))
    await expect(client.searchGames({ search: 'a' })).rejects.toMatchObject({ status: 400 })
    expect(fetchFn).toHaveBeenCalledOnce()
  })
})
