import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { useLocationHash } from './use-location-hash'

function Probe() {
  return <p>hash: {useLocationHash() || 'none'}</p>
}

afterEach(() => {
  window.location.hash = ''
})

it('follows the URL hash', async () => {
  const screen = await render(<Probe />)
  await expect.element(screen.getByText('hash: none')).toBeInTheDocument()
  window.location.hash = 'library'
  await expect.element(screen.getByText('hash: #library')).toBeInTheDocument()
})
