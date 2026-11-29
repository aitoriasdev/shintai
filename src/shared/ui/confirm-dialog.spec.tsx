import { expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { renderWithProviders } from '@/shared/lib/testing/render-with-providers'
import { ConfirmDialog } from './confirm-dialog'

function renderConfirm() {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const screen = renderWithProviders(
    <ConfirmDialog
      open
      title="Delete the backup?"
      description="This cannot be undone."
      confirmLabel="Delete"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  )
  return { screen, onConfirm, onCancel }
}

it('is a named, described alert dialog that starts on the safe choice', async () => {
  const { screen } = renderConfirm()
  const dialog = (await screen).getByRole('alertdialog', { name: 'Delete the backup?' })
  await expect.element(dialog).toHaveAccessibleDescription('This cannot be undone.')
  await expect.element(dialog).toHaveAttribute('aria-modal', 'true')
  await expect.element(dialog.getByRole('button', { name: 'Cancel' })).toHaveFocus()
})

it('confirms only through its action button', async () => {
  const { screen, onConfirm, onCancel } = renderConfirm()
  await (await screen).getByRole('button', { name: 'Delete' }).click()
  expect(onConfirm).toHaveBeenCalledOnce()
  expect(onCancel).not.toHaveBeenCalled()
})

it('cancels with the Cancel button and with Escape', async () => {
  const { screen, onConfirm, onCancel } = renderConfirm()
  await (await screen).getByRole('button', { name: 'Cancel' }).click()
  await userEvent.keyboard('{Escape}')
  expect(onCancel).toHaveBeenCalledTimes(2)
  expect(onConfirm).not.toHaveBeenCalled()
})
