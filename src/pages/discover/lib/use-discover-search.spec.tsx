import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { useDiscoverSearch } from './use-discover-search'

function Probe({ active = true }: { active?: boolean }) {
  const [text, setText] = useDiscoverSearch(active)
  return <input aria-label="Search" value={text} onChange={(event) => setText(event.target.value)} />
}

afterEach(() => {
  window.location.hash = ''
})

it('starts from the search in the URL', async () => {
  window.location.hash = 'discover?q=zelda&sort=newest'
  const screen = await render(<Probe />)
  await expect.element(screen.getByRole('textbox', { name: 'Search' })).toHaveValue('zelda')
})

it('writes the search to the URL once typing pauses: one history entry per search, not per keystroke', async () => {
  window.location.hash = 'discover?sort=newest'
  const screen = await render(<Probe />)
  const field = screen.getByRole('textbox', { name: 'Search' })
  const entries = window.history.length

  await field.fill('outer ')
  await expect.poll(() => window.location.hash).toBe('#discover?q=outer&sort=newest')
  await expect.element(field).toHaveValue('outer ') // the space being typed stays
  await field.fill('outer wilds')
  await expect.poll(() => window.location.hash).toBe('#discover?q=outer+wilds&sort=newest')
  expect(window.history.length).toBe(entries + 1)

  await field.fill('')
  await expect.poll(() => window.location.hash).toBe('#discover?sort=newest')
  expect(window.history.length).toBe(entries + 2)
})

it('shows a search that comes back through the back button', async () => {
  window.location.hash = 'discover?q=celeste'
  window.location.hash = 'discover?q=hades'
  const screen = await render(<Probe />)
  const field = screen.getByRole('textbox', { name: 'Search' })
  await expect.element(field).toHaveValue('hades')

  window.history.back()
  await expect.element(field).toHaveValue('celeste')
})

it('keeps the search, and leaves the URL alone, while another view is open', async () => {
  window.location.hash = 'discover?q=zelda'
  const screen = await render(<Probe />)
  window.location.hash = 'library'
  await screen.rerender(<Probe active={false} />)
  await new Promise((resolve) => setTimeout(resolve, 500))

  await expect.element(screen.getByRole('textbox', { name: 'Search' })).toHaveValue('zelda')
  expect(window.location.hash).toBe('#library')
})
