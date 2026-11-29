import type { LibraryEntry } from '@contracts/library'
import { afterEach, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { makeEntry, makeGame } from '@/shared/lib/testing/fixtures'
import { fakeApi } from '@/shared/lib/testing/fake-api'
import { renderWithProviders } from '@/shared/lib/testing/render-with-providers'
import { LibraryButton } from './library-button'

afterEach(() => vi.restoreAllMocks())

function serve(initial: LibraryEntry[]) {
  let entries = initial
  const calls: string[] = []
  vi.spyOn(window, 'fetch').mockImplementation(
    fakeApi(({ method, url }) => {
      calls.push(`${method} ${url.pathname}`)
      if (method === 'PUT') entries = [makeEntry()]
      if (method === 'DELETE') {
        entries = []
        return new Response(null, { status: 204 })
      }
      return Response.json(method === 'PUT' ? entries[0] : entries)
    }),
  )
  return calls
}

it('adds a game to the library', async () => {
  const calls = serve([])
  const screen = await renderWithProviders(<LibraryButton game={makeGame()} />)
  await screen.getByRole('button', { name: 'Add to library' }).click()
  await expect.element(screen.getByRole('button', { name: 'Remove from library' })).toBeVisible()
  expect(calls).toContain('PUT /api/library/Q1')
})

it('asks in its own dialog before removing a game, with focus on Cancel', async () => {
  const calls = serve([makeEntry()])
  const screen = await renderWithProviders(<LibraryButton game={makeGame({ title: 'Celeste' })} />)
  const button = screen.getByRole('button', { name: 'Remove from library' })

  await button.click()
  const confirm = screen.getByRole('alertdialog', { name: 'Remove “Celeste” from your library?' })
  await expect.element(confirm).toHaveAccessibleDescription('Its score and status will be lost.')
  await expect.element(confirm.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect.element(confirm).not.toBeInTheDocument()
  await expect.element(button).toHaveFocus()

  await button.click()
  await userEvent.keyboard('{Escape}')
  await expect.element(screen.getByRole('alertdialog')).not.toBeInTheDocument()
  expect(calls).not.toContain('DELETE /api/library/Q1')

  await button.click()
  await screen.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click()
  await expect.element(screen.getByRole('button', { name: 'Add to library' })).toHaveFocus()
  expect(calls).toContain('DELETE /api/library/Q1')
})
