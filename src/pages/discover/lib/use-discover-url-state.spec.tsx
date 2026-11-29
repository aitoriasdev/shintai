import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { useDiscoverUrlState } from './use-discover-url-state'

function Probe() {
  const [{ query, sort, filters }, setState] = useDiscoverUrlState()
  return (
    <>
      <p>
        {query || 'none'} {sort} {filters.platform ?? 'any'}
      </p>
      <button type="button" onClick={() => setState({ query, sort: 'oldest', filters: { ...NO_CATALOG_FILTERS, platform: 'snes' } })}>
        change
      </button>
      <button type="button" onClick={() => setState({ query: 'zelda', sort, filters }, { history: 'replace' })}>
        search
      </button>
    </>
  )
}

afterEach(() => {
  window.location.hash = ''
})

it('reads the state from the hash and writes changes back to it', async () => {
  window.location.hash = 'discover?sort=title-asc'
  const screen = await render(<Probe />)
  await expect.element(screen.getByText('none title-asc any')).toBeInTheDocument()

  const entries = window.history.length
  await screen.getByRole('button', { name: 'change' }).click()
  expect(window.location.hash).toBe('#discover?sort=oldest&platform=snes')
  await expect.element(screen.getByText('none oldest snes')).toBeInTheDocument()
  expect(window.history.length).toBe(entries + 1)
})

it('can replace the current history entry instead of adding one', async () => {
  const screen = await render(<Probe />)
  const entries = window.history.length
  await screen.getByRole('button', { name: 'search' }).click()

  await expect.element(screen.getByText('zelda relevance any')).toBeInTheDocument()
  expect(window.location.hash).toBe('#discover?q=zelda')
  expect(window.history.length).toBe(entries)
})
