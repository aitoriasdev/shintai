import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { useSkipEmptyPages } from './use-skip-empty-pages'

function Probe(props: { games: number; hasNextPage: boolean; isFetching?: boolean; isError?: boolean; fetchNextPage: () => void }) {
  const waiting = useSkipEmptyPages(props.games, { isFetching: false, isError: false, ...props })
  return <p>{waiting ? 'waiting' : 'settled'}</p>
}

it('fetches past an empty page that has more after it', async () => {
  const fetchNextPage = vi.fn()
  const screen = await render(<Probe games={0} hasNextPage fetchNextPage={fetchNextPage} />)
  await expect.element(screen.getByText('waiting')).toBeInTheDocument()
  expect(fetchNextPage).toHaveBeenCalledOnce()
})

it('leaves pages with games, finished results and errors alone', async () => {
  const fetchNextPage = vi.fn()
  await render(<Probe games={3} hasNextPage fetchNextPage={fetchNextPage} />)
  await render(<Probe games={0} hasNextPage={false} fetchNextPage={fetchNextPage} />)
  const screen = await render(<Probe games={0} hasNextPage isError fetchNextPage={fetchNextPage} />)
  await expect.element(screen.getByText('settled').last()).toBeInTheDocument()
  expect(fetchNextPage).not.toHaveBeenCalled()
})

it('waits for a fetch in progress', async () => {
  const fetchNextPage = vi.fn()
  await render(<Probe games={0} hasNextPage isFetching fetchNextPage={fetchNextPage} />)
  expect(fetchNextPage).not.toHaveBeenCalled()
})
