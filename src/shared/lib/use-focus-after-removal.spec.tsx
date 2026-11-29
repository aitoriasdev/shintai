import { useState } from 'react'
import { afterEach, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { useFocusAfterRemoval } from './use-focus-after-removal'

function Chips() {
  const [items, setItems] = useState(['A', 'B', 'C'])
  const { listRef, removed } = useFocusAfterRemoval<HTMLUListElement>()
  return (
    <main>
      <h1 tabIndex={-1}>Page</h1>
      {items.length > 0 && (
        <ul ref={listRef}>
          {items.map((item, index) => (
            <li key={item}>
              <button
                type="button"
                onClick={() => {
                  removed(index)
                  setItems(items.filter((other) => other !== item))
                }}
              >
                Remove {item}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

afterEach(() => document.body.replaceChildren())

it('moves focus to the next button, then the previous, then the page heading', async () => {
  const screen = await render(<Chips />)
  await screen.getByRole('button', { name: 'Remove B' }).click()
  await expect.element(screen.getByRole('button', { name: 'Remove C' })).toHaveFocus()

  await screen.getByRole('button', { name: 'Remove C' }).click()
  await expect.element(screen.getByRole('button', { name: 'Remove A' })).toHaveFocus()

  await screen.getByRole('button', { name: 'Remove A' }).click()
  await expect.element(screen.getByRole('heading', { name: 'Page' })).toHaveFocus()
})
