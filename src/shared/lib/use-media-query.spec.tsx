import { afterEach, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { useMediaQuery } from './use-media-query'

function Probe({ query }: { query: string }) {
  return <p>{useMediaQuery(query) ? 'matches' : 'does not match'}</p>
}

afterEach(() => page.viewport(414, 896))

it('follows the media query as it changes', async () => {
  await page.viewport(500, 800)
  const screen = await render(<Probe query="(min-width: 600px)" />)
  await expect.element(screen.getByText('does not match')).toBeInTheDocument()

  await page.viewport(800, 800)
  await expect.element(screen.getByText('matches')).toBeInTheDocument()
})
