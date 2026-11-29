import { useState } from 'react'
import { expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { NativeSwitch } from './native-switch'

function Example({ disabled = false }: { disabled?: boolean }) {
  const [on, setOn] = useState(false)
  return <NativeSwitch label="High contrast" description="Stronger colours." checked={on} onChange={setOn} disabled={disabled} />
}

it('is a switch named by its label and described by its hint', async () => {
  const screen = await render(<Example />)
  const toggle = screen.getByRole('switch', { name: 'High contrast' })
  await expect.element(toggle).not.toBeChecked()
  await expect.element(toggle).toHaveAccessibleDescription('Stronger colours.')
})

it('toggles with a click on its label and with the Space key', async () => {
  const screen = await render(<Example />)
  const toggle = screen.getByRole('switch', { name: 'High contrast' })

  await screen.getByText('High contrast').click()
  await expect.element(toggle).toBeChecked()

  await userEvent.keyboard(' ')
  await expect.element(toggle).not.toBeChecked()
})

it('can be locked', async () => {
  const screen = await render(<Example disabled />)
  await expect.element(screen.getByRole('switch', { name: 'High contrast' })).toBeDisabled()
})
