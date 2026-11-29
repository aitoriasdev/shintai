import { expect, type Page, test } from '@playwright/test'
import { resetLibrary, stubCatalog } from '@/shared/lib/testing/e2e-catalog'
import { expectAccessible } from '@/shared/lib/testing/expect-accessible'

test.beforeEach(async ({ page }) => {
  await resetLibrary(page)
  await stubCatalog(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Accessibility' }).click()
  await expect(page.getByRole('group', { name: 'Accessibility' })).toBeVisible()
}

async function setTheme(page: Page, theme: 'Light' | 'Dark') {
  await page.getByRole('button', { name: 'Preferences' }).click()
  await page.getByRole('radio', { name: theme }).check()
  await page.keyboard.press('Escape')
}

/** Discover with a favourite, the library page and the details dialog. */
async function expectEveryViewAccessible(page: Page) {
  await page.getByRole('button', { name: 'Favourite: Celeste' }).click()
  await expectAccessible(page)

  await page.getByRole('link', { name: /My library/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My library' })).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Celeste', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Celeste' })).toBeVisible()
  await expectAccessible(page)
}

async function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}

for (const theme of ['Dark', 'Light'] as const) {
  test(`the open accessibility panel is accessible in the ${theme.toLowerCase()} theme`, async ({ page }) => {
    await setTheme(page, theme)
    await openMenu(page)
    await expectAccessible(page)
  })

  test(`high contrast meets WCAG 2.1 AA on every view in the ${theme.toLowerCase()} theme`, async ({ page }) => {
    await setTheme(page, theme)
    await openMenu(page)
    await page.getByRole('switch', { name: 'High contrast' }).check()
    await page.keyboard.press('Escape')
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'more')
    await expectEveryViewAccessible(page)
  })
}

test('the settings are applied before the app renders after a reload', async ({ page }) => {
  await openMenu(page)
  await page.getByRole('switch', { name: 'Reduce motion' }).check()
  await page.getByRole('switch', { name: 'High contrast' }).check()
  await page.getByRole('switch', { name: 'Dyslexia-friendly font' }).check()
  await page.getByRole('switch', { name: 'Wider text spacing' }).check()
  await page.getByRole('radio', { name: 'Larger' }).check()

  // Stop the app bundle from loading: only the inline script in index.html can apply the settings now.
  await page.route('**/assets/*.js', (route) => route.abort())
  await page.reload()
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-motion', 'reduce')
  await expect(html).toHaveAttribute('data-contrast', 'more')
  await expect(html).toHaveAttribute('data-font', 'dyslexia')
  await expect(html).toHaveAttribute('data-text-spacing', 'wide')
  await expect(html).toHaveAttribute('data-text-size', 'larger')
})

test('follows the operating system’s "increase contrast" setting, and says why the switch is locked', async ({ page }) => {
  await page.emulateMedia({ contrast: 'more' })
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'more')

  await openMenu(page)
  const toggle = page.getByRole('switch', { name: 'High contrast' })
  await expect(toggle).toBeChecked()
  await expect(toggle).toBeDisabled()
  await expect(toggle).toHaveAccessibleDescription('On, because your device asks for it.')

  await page.emulateMedia({ contrast: 'no-preference' })
  await expect(page.locator('html')).not.toHaveAttribute('data-contrast', 'more')
  await expect(toggle).toBeEnabled()
})

test('reduce motion stops CSS animations', async ({ page }) => {
  await openMenu(page)
  await page.getByRole('switch', { name: 'Reduce motion' }).check()
  const duration = await page
    .getByRole('button', { name: 'Accessibility' })
    .evaluate((element) => getComputedStyle(element).transitionDuration)
  expect(parseFloat(duration)).toBeLessThan(0.001)
})

test('the largest text with wide spacing and the dyslexia font reflows at 320 px (1.4.4, 1.4.10, 1.4.12)', async ({ page }) => {
  await openMenu(page)
  await page.getByRole('radio', { name: 'Larger' }).check()
  await page.getByRole('switch', { name: 'Wider text spacing' }).check()
  await page.getByRole('switch', { name: 'Dyslexia-friendly font' }).check()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 320, height: 640 })

  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
  await expectAccessible(page)

  await page.getByRole('link', { name: /My library/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My library' })).toBeVisible()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)

  await page.getByRole('link', { name: /Discover/ }).click()
  await page.getByRole('button', { name: 'Celeste', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Celeste' })).toBeVisible()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
  await expectAccessible(page)
})
