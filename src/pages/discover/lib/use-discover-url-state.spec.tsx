import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { NO_CATALOG_FILTERS } from '@/entities/game/model/game-search-params'
import { useDiscoverUrlState } from './use-discover-url-state'

function Probe() {
  const [{ sort, filters }, setState] = useDiscoverUrlState()
  return (
    <>
      <p>
        {sort} {filters.platform ?? 'any'}
      </p>
      <button type="button" onClick={() => setState({ sort: 'oldest', filters: { ...NO_CATALOG_FILTERS, platform: 'snes' } })}>
        change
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
  await expect.element(screen.getByText('title-asc any')).toBeInTheDocument()

  await screen.getByRole('button', { name: 'change' }).click()
  expect(window.location.hash).toBe('#discover?sort=oldest&platform=snes')
  await expect.element(screen.getByText('oldest snes')).toBeInTheDocument()
})
