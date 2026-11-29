import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { renderWithProviders } from '@/shared/lib/testing/render-with-providers'
import { Dialog } from './dialog'

let appRoot: HTMLDivElement

beforeEach(() => {
  appRoot = document.createElement('div')
  appRoot.id = 'root'
  appRoot.innerHTML = '<button type="button">Behind the dialog</button>'
  document.body.prepend(appRoot)
})

afterEach(() => appRoot.remove())

function renderDialog(open: boolean, onClose = vi.fn()) {
  return renderWithProviders(
    <Dialog open={open} onClose={onClose} labelledBy="dialog-title">
      <h2 id="dialog-title">Game details</h2>
      <button type="button">Inside</button>
    </Dialog>,
  )
}

it('renders nothing when closed', async () => {
  const screen = await renderDialog(false)
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument()
  expect(appRoot.hasAttribute('inert')).toBe(false)
})

it('is a named modal that takes focus and makes the page behind it inert', async () => {
  const screen = await renderDialog(true)
  const dialog = screen.getByRole('dialog', { name: 'Game details' })

  await expect.element(dialog).toHaveAttribute('aria-modal', 'true')
  await expect.element(dialog).toHaveFocus()
  expect(appRoot.hasAttribute('inert')).toBe(true)
})

it('falls back to the main content when the opener is gone (2.4.3)', async () => {
  const main = document.createElement('main')
  main.tabIndex = -1
  appRoot.append(main)
  const opener = appRoot.querySelector('button')!
  opener.focus()

  const screen = await renderDialog(true)
  opener.remove()
  await screen.rerender(
    <Dialog open={false} onClose={vi.fn()} labelledBy="dialog-title">
      {null}
    </Dialog>,
  )
  expect(document.activeElement).toBe(main)
})

it('closes on Escape and restores the page', async () => {
  const onClose = vi.fn()
  const screen = await renderDialog(true, onClose)
  await userEvent.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalled()

  await screen.rerender(
    <Dialog open={false} onClose={onClose} labelledBy="dialog-title">
      {null}
    </Dialog>,
  )
  expect(appRoot.hasAttribute('inert')).toBe(false)
})

it('opens as a full-height drawer along the end edge', async () => {
  const screen = await renderWithProviders(
    <Dialog open onClose={vi.fn()} labelledBy="drawer-title" placement="end">
      <h2 id="drawer-title">Filters</h2>
    </Dialog>,
  )
  const drawer = screen.getByRole('dialog', { name: 'Filters' })
  await expect.element(drawer).toHaveFocus()
  await expect
    .poll(() => {
      const box = drawer.element().getBoundingClientRect()
      const overlay = drawer.element().parentElement!.getBoundingClientRect()
      return [Math.round(box.right), Math.round(box.top), Math.round(box.height), box.left > overlay.left]
    })
    .toEqual([Math.round(drawer.element().parentElement!.getBoundingClientRect().right), 0, window.innerHeight, true])
})

it('stacks: a dialog opened from another makes it inert, takes Escape, and gives focus back to it', async () => {
  const onCloseDetails = vi.fn()
  const onCloseConfirm = vi.fn()
  const nested = (confirmOpen: boolean) => (
    <Dialog open onClose={onCloseDetails} labelledBy="details-title">
      <h2 id="details-title">Game details</h2>
      <button type="button">Remove</button>
      <Dialog open={confirmOpen} onClose={onCloseConfirm} labelledBy="confirm-title" role="alertdialog" placement="alert">
        <h2 id="confirm-title">Remove it?</h2>
      </Dialog>
    </Dialog>
  )
  const screen = await renderWithProviders(nested(false))
  const details = screen.getByRole('dialog', { name: 'Game details' })
  await details.getByRole('button', { name: 'Remove' }).click()

  await screen.rerender(nested(true))
  const confirm = screen.getByRole('alertdialog', { name: 'Remove it?' })
  await expect.element(confirm).toHaveFocus()
  expect(details.element().parentElement!.inert).toBe(true)

  await userEvent.keyboard('{Escape}')
  expect(onCloseConfirm).toHaveBeenCalledOnce()
  expect(onCloseDetails).not.toHaveBeenCalled()

  await screen.rerender(nested(false))
  await expect.element(details.getByRole('button', { name: 'Remove' })).toHaveFocus()
  expect(details.element().parentElement!.inert).toBe(false)
  expect(appRoot.inert).toBe(true)
})
