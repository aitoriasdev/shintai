import type { GameDetails } from '@contracts/game'
import { afterEach, expect, it, vi } from 'vitest'
import { fakeApi } from '@/shared/lib/testing/fake-api'
import { makeGame } from '@/shared/lib/testing/fixtures'
import { renderWithProviders } from '@/shared/lib/testing/render-with-providers'
import { GameDetailsDialog } from './game-details-dialog'

afterEach(() => vi.restoreAllMocks())

/** A typical article: an intro longer than the six clamped lines, and the five facts. */
const details: GameDetails = {
  extract: 'Grand Theft Auto IV is a 2008 action-adventure game developed by Rockstar North. '.repeat(12),
  coverUrl: null,
  wikipediaUrl: 'https://en.wikipedia.org/wiki/Grand_Theft_Auto_IV',
  releaseDate: '2008-04-29',
  platforms: ['Microsoft Windows', 'PlayStation 3', 'Xbox 360', 'Xbox One'],
  genres: ['Action-adventure'],
  developers: ['Rockstar North', 'Rockstar Toronto'],
  publishers: ['Rockstar Games'],
}

it('is announced, and stands in for the loaded details at about their height, so the dialog does not jump', async () => {
  let respond = () => {}
  const answered = new Promise<void>((resolve) => (respond = resolve))
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(async ({ url }) => {
      if (!url.pathname.startsWith('/api/games/')) return Response.json([])
      await answered
      return Response.json(details)
    }),
  )
  const screen = await renderWithProviders(<GameDetailsDialog game={makeGame({ title: 'Grand Theft Auto IV' })} onClose={vi.fn()} />)
  const dialog = screen.getByRole('dialog', { name: 'Grand Theft Auto IV' })
  // The information column, which holds the details (and scrolls on its own from `sm` up).
  const column = () => dialog.element().querySelector('h2')!.closest<HTMLElement>('.space-y-6')!

  await expect.element(dialog.getByRole('status').getByText('Loading details…')).toBeInTheDocument()
  const loading = column().scrollHeight

  respond()
  await expect.element(dialog.getByRole('link', { name: /Read more on Wikipedia/ })).toBeVisible()
  const loaded = column().scrollHeight
  expect(Math.abs(loaded - loading) / loaded).toBeLessThan(0.1)
})
