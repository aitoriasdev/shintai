import { expect, type Page, test } from '@playwright/test'
import { gameCard, resetLibrary, stubCatalog } from '@/shared/lib/testing/e2e-catalog'
import { expectAccessible } from '@/shared/lib/testing/expect-accessible'

test.beforeEach(async ({ page }) => {
  await resetLibrary(page)
  await stubCatalog(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Notable games' })).toBeVisible()
})

const grid = (page: Page) => page.getByRole('region', { name: 'Games' }).getByRole('listitem')

test('browses, searches and filters the catalog', async ({ page }) => {
  await expect(grid(page)).toHaveCount(3)

  await page.keyboard.press('/')
  await page.keyboard.type('outer')
  await expect(page.getByRole('heading', { level: 1, name: 'Results for “outer”' })).toBeVisible()
  await expect(page).toHaveTitle('Results for “outer” · Shintai')
  await expect(grid(page)).toHaveCount(1)
  await expect(page.getByRole('status').filter({ hasText: 'Results for “outer”: 1 game' })).toBeAttached()

  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Filters' }).click()
  await page.getByRole('combobox', { name: 'Release year' }).selectOption('2020')
  await page.getByRole('button', { name: 'Show games' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Notable games of 2020' })).toBeVisible()
  await expect(gameCard(page, 'Hades')).toBeVisible()
  await expect(grid(page)).toHaveCount(1)
})

test('sorts the catalog and filters it from the drawer', async ({ page }) => {
  const titles = page.getByRole('region', { name: 'Games' }).getByRole('heading', { level: 2 })
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Title, Z to A')
  await expect(titles).toHaveText(['Outer Wilds', 'Hades', 'Celeste'])

  await page.getByRole('button', { name: 'Filters' }).click()
  const drawer = page.getByRole('dialog', { name: 'Filter games' })
  await expect(drawer).toBeVisible()
  await expectAccessible(page)
  await drawer.getByRole('combobox', { name: 'Platform' }).selectOption('Nintendo Switch')
  await drawer.getByRole('button', { name: 'Show games' }).click()

  await expect(titles).toHaveText(['Hades', 'Celeste'])
  await expect(page.getByRole('button', { name: 'Filters (1 active)' })).toBeFocused()
  await page.getByRole('button', { name: 'Remove filter: Platform: Nintendo Switch' }).click()
  await expect(titles).toHaveCount(3)
})

test('keeps the sort and filters in the URL: reload, back button and shared links', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Title, Z to A')
  await page.getByRole('button', { name: 'Filters' }).click()
  await page.getByRole('combobox', { name: 'Platform' }).selectOption('Nintendo Switch')
  await page.getByRole('button', { name: 'Show games' }).click()
  await expect(page).toHaveURL(/#discover\?sort=title-desc&platform=switch$/)

  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Sort by' })).toHaveValue('title-desc')
  await expect(page.getByRole('region', { name: 'Games' }).getByRole('heading', { level: 2 })).toHaveText(['Hades', 'Celeste'])

  await page.goBack()
  await expect(page).toHaveURL(/#discover\?sort=title-desc$/)
  await expect(page.getByRole('button', { name: 'Filters' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Games' }).getByRole('heading', { level: 2 })).toHaveCount(3)

  await page.goto('/#discover?year=2020')
  await expect(page.getByRole('heading', { level: 1, name: 'Notable games of 2020' })).toBeVisible()
})

test('keeps the search in the URL, and in the Discover tab while the library is open', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Title, Z to A')
  await page.getByRole('searchbox', { name: 'Search all games' }).fill('outer')
  await expect(page).toHaveURL(/#discover\?q=outer&sort=title-desc$/)

  await page.reload()
  await expect(page.getByRole('searchbox', { name: 'Search all games' })).toHaveValue('outer')
  await expect(page.getByRole('heading', { level: 1, name: 'Results for “outer”' })).toBeVisible()

  await page.getByRole('link', { name: /My library/ }).click()
  await page.getByRole('link', { name: 'Discover' }).click()
  await expect(page).toHaveURL(/#discover\?q=outer&sort=title-desc$/)
  await expect(page.getByRole('searchbox', { name: 'Search all games' })).toHaveValue('outer')

  await page.goto('/#discover?q=hades')
  await expect(page.getByRole('searchbox', { name: 'Search all games' })).toHaveValue('hades')
  await expect(gameCard(page, 'Hades')).toBeVisible()
  await expect(grid(page)).toHaveCount(1)
})

test('the filter drawer fits a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.getByRole('button', { name: 'Filters' }).click()
  const drawer = page.getByRole('dialog', { name: 'Filter games' })
  await expect(drawer.getByRole('button', { name: 'Show games' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  await expectAccessible(page)
})

test('tracks games straight from the grid', async ({ page }) => {
  await page.getByRole('button', { name: 'Favourite: Celeste' }).click()
  await page.getByRole('button', { name: 'Completed: Hades' }).click()

  await expect(page.getByRole('button', { name: 'Favourite: Celeste' })).toHaveAttribute('aria-pressed', 'true')
  await expect(gameCard(page, 'Hades').getByText('Completed', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'My library (2 games)' })).toBeVisible()
})

test('meets WCAG 2.1 AA', async ({ page }) => {
  await page.getByRole('button', { name: 'Favourite: Celeste' }).click()
  await expect(page.getByRole('link', { name: 'My library (1 game)' })).toBeVisible()
  await expectAccessible(page)
})
