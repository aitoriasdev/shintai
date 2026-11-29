import { afterEach, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { fakeApi } from '@/shared/lib/testing/fake-api'
import { renderWithProviders } from '@/shared/lib/testing/render-with-providers'
import { makeGame, problemResponse } from '@/shared/lib/testing/fixtures'
import { DiscoverPage } from './discover-page'

afterEach(() => {
  vi.restoreAllMocks()
  window.location.hash = ''
})

function recordSearches() {
  const searches: string[] = []
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ url }) => {
      if (url.pathname !== '/api/games/search') return Response.json([])
      searches.push(url.search)
      const year = url.searchParams.get('year')
      return Response.json({ games: [makeGame({ title: year ? `Game of ${year}` : 'Celeste' })], nextCursor: null })
    }),
  )
  return searches
}

it('opens with the most notable games, and sorts them', async () => {
  const searches = recordSearches()
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await expect.element(screen.getByRole('heading', { name: 'Notable games' })).toBeVisible()
  await expect.element(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('relevance')

  await screen.getByRole('combobox', { name: 'Sort by' }).selectOptions('Newest first')
  await expect.poll(() => searches).toEqual(['', '?sort=newest'])
})

it('calls relevance "best match" while searching', async () => {
  recordSearches()
  window.location.hash = 'discover?q=zelda'
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await expect.element(screen.getByRole('option', { name: 'Best match' })).toBeInTheDocument()
})

it('filters in a drawer, shows the filters in use as chips, and removes them', async () => {
  const searches = recordSearches()
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)

  await screen.getByRole('button', { name: 'Filters' }).click()
  const drawer = screen.getByRole('dialog', { name: 'Filter games' })
  await drawer.getByRole('combobox', { name: 'Release year' }).selectOptions('1998')
  await drawer.getByRole('combobox', { name: 'Platform' }).selectOptions('Nintendo 64')
  await expect
    .element(drawer.getByRole('combobox', { name: 'Publisher' }))
    .toHaveAccessibleDescription('Includes publishers in any region.')
  expect(searches).toEqual(['']) // nothing reloads while the drawer is open
  await drawer.getByRole('button', { name: 'Show games' }).click()

  await expect.element(screen.getByRole('heading', { name: 'Filtered games' })).toBeVisible()
  await expect.element(screen.getByRole('button', { name: 'Filters (2 active)' })).toHaveFocus()
  expect(searches.at(-1)).toBe('?year=1998&platform=n64')

  await screen.getByRole('button', { name: 'Remove filter: Platform: Nintendo 64' }).click()
  await expect.element(screen.getByRole('heading', { name: 'Notable games of 1998' })).toBeVisible()
  await expect.element(screen.getByRole('button', { name: 'Remove filter: Release year: 1998' })).toHaveFocus()
})

it('discards drawer changes closed without "Show games"', async () => {
  const searches = recordSearches()
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await screen.getByRole('button', { name: 'Filters' }).click()
  await screen.getByRole('combobox', { name: 'Genre' }).selectOptions('Platformer')
  await userEvent.keyboard('{Escape}')
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument()

  await screen.getByRole('button', { name: 'Filters' }).click()
  await expect.element(screen.getByRole('combobox', { name: 'Genre' })).toHaveValue('')
  expect(searches).toEqual([''])
})

it('keeps loading past empty pages of the year sorts', async () => {
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ url }) => {
      if (url.pathname !== '/api/games/search') return Response.json([])
      return url.searchParams.get('cursor') === '9.0'
        ? Response.json({ games: [makeGame({ title: 'Pong' })], nextCursor: null })
        : Response.json({ games: [], nextCursor: '9.0' })
    }),
  )
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await expect.element(screen.getByRole('heading', { name: 'Pong' })).toBeVisible()
  await expect.element(screen.getByRole('heading', { name: 'No games found' })).not.toBeInTheDocument()
})

it('shows an empty state when nothing matches', async () => {
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ url }) => Response.json(url.pathname === '/api/library' ? [] : { games: [], nextCursor: null })),
  )
  window.location.hash = 'discover?q=zzzz'
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await expect.element(screen.getByRole('heading', { name: 'No games found' })).toBeVisible()
})

it('shows the API error with a retry', async () => {
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ url }) => (url.pathname === '/api/library' ? Response.json([]) : problemResponse('upstream-unavailable'))),
  )
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  await expect.element(screen.getByText('Wikipedia is unavailable right now. Try again in a moment.')).toBeVisible()
  await expect.element(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
})

it('keeps loaded games when the next page fails, and retries just that page', async () => {
  let failNextPage = true
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ url }) => {
      if (url.pathname === '/api/library') return Response.json([])
      if (!url.searchParams.has('cursor')) return Response.json({ games: [makeGame({ title: 'Celeste' })], nextCursor: '24' })
      if (failNextPage) return problemResponse('upstream-unavailable')
      return Response.json({ games: [makeGame({ id: 'Q2', pageId: 2, title: 'Hades' })], nextCursor: null })
    }),
  )

  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)
  const alert = screen.getByRole('alert')
  await expect.element(alert.getByText('Could not load more games', { exact: false })).toBeVisible()
  await expect.element(screen.getByRole('heading', { name: 'Celeste' })).toBeVisible()

  failNextPage = false
  await alert.getByRole('button', { name: 'Try again' }).click()
  await expect.element(screen.getByRole('heading', { name: 'Hades' })).toBeVisible()
  await expect.element(screen.getByRole('heading', { name: 'Celeste' })).toBeVisible()
})

it('opens with the search, sort and filters in the URL, and writes changes back to it', async () => {
  window.location.hash = 'discover?q=mario&sort=oldest&platform=snes'
  const searches = recordSearches()
  const screen = await renderWithProviders(<DiscoverPage onOpen={vi.fn()} />)

  await expect.element(screen.getByRole('combobox', { name: 'Sort by' })).toHaveValue('oldest')
  await expect.element(screen.getByRole('button', { name: 'Remove filter: Platform: Super Nintendo' })).toBeVisible()
  await expect.element(screen.getByRole('heading', { level: 1, name: 'Results for “mario”' })).toBeVisible()
  expect(searches[0]).toBe('?q=mario&sort=oldest&platform=snes')

  await screen.getByRole('combobox', { name: 'Sort by' }).selectOptions('Title, A to Z')
  expect(window.location.hash).toBe('#discover?q=mario&sort=title-asc&platform=snes')
})
