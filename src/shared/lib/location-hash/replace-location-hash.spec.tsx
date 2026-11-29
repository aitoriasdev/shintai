import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { replaceLocationHash } from './replace-location-hash'
import { useLocationHash } from './use-location-hash'

function Probe() {
  return <p>hash: {useLocationHash() || 'none'}</p>
}

afterEach(() => {
  window.location.hash = ''
})

it('replaces the hash without a new history entry, and tells useLocationHash', async () => {
  const screen = await render(<Probe />)
  const entries = window.history.length
  replaceLocationHash('#discover?q=zelda')

  await expect.element(screen.getByText('hash: #discover?q=zelda')).toBeInTheDocument()
  expect(window.history.length).toBe(entries)
})
