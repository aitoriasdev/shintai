import { afterEach, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { getAnnouncement } from '@/shared/lib/announce'
import { resetAccessibilitySettings } from '../model/accessibility-store'
import { AppHeader } from './app-header'

const HREFS = { discover: '#discover', library: '#library' }

afterEach(() => {
  resetAccessibilitySettings()
  window.localStorage.clear()
})

const root = document.documentElement

const renderMenu = async () => {
  const screen = await render(
    <AppHeader view="discover" onViewChange={() => {}} hrefs={HREFS} libraryCount={1} search={<input aria-label="search" />} />,
  )
  await screen.getByRole('button', { name: 'Accessibility' }).click()
  await expect.element(screen.getByRole('group', { name: 'Accessibility' })).toBeVisible()
  return screen
}

it('opens from the header and closes with Escape, returning focus to its button', async () => {
  const screen = await renderMenu()
  await expect.element(screen.getByRole('button', { name: 'Accessibility', expanded: true })).toBeVisible()

  await userEvent.keyboard('{Escape}')
  await expect.element(screen.getByRole('button', { name: 'Accessibility', expanded: false })).toHaveFocus()
  await expect.element(screen.getByRole('switch', { name: 'High contrast' })).not.toBeInTheDocument()
})

it('turns each setting on and off', async () => {
  const screen = await renderMenu()

  for (const [name, attribute] of [
    ['Reduce motion', 'data-motion'],
    ['High contrast', 'data-contrast'],
    ['Dyslexia-friendly font', 'data-font'],
    ['Wider text spacing', 'data-text-spacing'],
  ] as const) {
    const toggle = screen.getByRole('switch', { name })
    await toggle.click()
    await expect.element(toggle).toBeChecked()
    expect(root.hasAttribute(attribute)).toBe(true)
    await toggle.click()
    expect(root.hasAttribute(attribute)).toBe(false)
  }
})

it('changes the text size', async () => {
  const screen = await renderMenu()
  await expect.element(screen.getByRole('group', { name: 'Text size' })).toBeVisible()

  await screen.getByRole('radio', { name: 'Larger' }).click()
  expect(root.dataset.textSize).toBe('larger')
  await screen.getByRole('radio', { name: 'Default' }).click()
  expect(root.hasAttribute('data-text-size')).toBe(false)
})

it('resets every setting and says so', async () => {
  const screen = await renderMenu()
  await screen.getByRole('switch', { name: 'High contrast' }).click()
  await screen.getByRole('radio', { name: 'Large' }).click()

  await screen.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect.element(screen.getByRole('switch', { name: 'High contrast' })).not.toBeChecked()
  await expect.element(screen.getByRole('radio', { name: 'Default' })).toBeChecked()
  await expect.poll(getAnnouncement).toBe('Accessibility settings reset to the defaults.')
})
