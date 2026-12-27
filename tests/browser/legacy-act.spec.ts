import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { storyOrders } from '../integration/legacy-orders'
const key = 'golden-empires.succession.v1.6'
const seed = readFileSync('scripts/b24-checkpoint.json', 'utf8')
const events = storyOrders()
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
test.setTimeout(90000)
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})
async function restoreAt(page: Page, count: number) {
  await page.goto('/?act=6')
  await expect(page.locator('.lg-page')).toBeVisible()
  await page.evaluate(
    ([k, data]) => localStorage.setItem(k, data),
    [key, JSON.stringify({ version: 1, seed, events: events.slice(0, count) })],
  )
  await page.reload()
}
test('P8 story preview uses a separate journal, resumes a field on mobile and leaves tactical levels alone', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Choose act').click()
  await page.getByRole('link', { name: 'Preview Act VI story' }).click()
  await expect(page.getByRole('heading', { name: 'The Kingdom of Lan Xang' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, 'Prepare B24').click()
  await button(page, 'Begin B24').click()
  await expect(page.locator('.rd-strip')).toContainText('Guard E3')
  await button(page, '+ Recruit').click()
  await button(page, /Archers ·/).click()
  await button(page, 'End turn').click()
  await expect(page.locator('.rd-right')).toContainText('Round 2/13')
  await page.reload()
  await expect(page.locator('.rd-right')).toContainText('Round 2/13')
  await button(page, 'Campaign').click()
  await expect(button(page, 'Resume B24')).toBeVisible()
  await page.goto('/?field=B24')
  await expect(page.locator('.rd-right')).toContainText('Round 1/')
  expect(
    await page.evaluate(() => localStorage.getItem('golden-empires.succession.v1.main')),
  ).toBeNull()
  await page.goto('/?act=6')
  await expect(page.locator('.rd-right')).toContainText('Round 2/13')
})
test('P8 story council requires all targets and remembers the promotion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await restoreAt(
    page,
    events.findIndex((e) => e.type === 'vote'),
  )
  await button(page, 'Convene council').click()
  await button(page, 'Call the vote').click()
  await expect(page.getByRole('alert')).toContainText('treasury')
  await button(page, /Collect in silver/).click()
  await button(page, 'Call the vote').click()
  await expect(page.getByRole('dialog')).toContainText('Imperial Sovereign')
  await button(page, 'Continue to B27').click()
  await page.reload()
  await expect(button(page, 'Prepare B27')).toBeVisible()
  await button(page, 'Commander').click()
  await expect(page.getByRole('dialog')).toContainText('Imperial Sovereign')
})
test('P8 story victory, ending, practice and preview reset', async ({ page }) => {
  await restoreAt(page, events.length - 1)
  await button(page, 'Record victory').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Stable legacy · 89/100')
  await expect(dialog).toContainText('Historical epilogue')
  await expect(dialog.locator('meter')).toHaveCount(5)
  const before = await page.evaluate((k) => localStorage.getItem(k), key)
  await button(page, /Practice B24/).click()
  await button(page, 'End turn').click()
  await expect(page.locator('.rd-right')).toContainText('Round 2/13')
  await button(page, 'Campaign').click()
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(before)
  await page.reload()
  await expect(page.locator('.lg-path')).toContainText('28 / 28 missions')
  await button(page, 'Reset preview').click()
  await button(page, 'Reset Act VI preview').click()
  await expect(button(page, 'Prepare B24')).toBeVisible()
})
test('P8 story continues from a completed B23 main save and guards corrupt journals', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Choose act').waitFor()
  await page.evaluate((raw) => localStorage.setItem('golden-empires:B01:pending', raw), seed)
  await page.reload()
  await button(page, /Continue to Act VI/).click()
  await expect(button(page, 'Prepare B24')).toBeVisible()
  await expect(page.locator('.lg-preview')).toHaveCount(0)
  await button(page, 'Prepare B24').click()
  await button(page, 'Begin B24').click()
  await page.reload()
  await expect(page.locator('.rd-right')).toContainText('Round 1/13')
  await page.evaluate((k) => localStorage.setItem(k, 'unreadable'), key)
  await page.goto('/?act=6')
  await expect(button(page, 'Prepare B24')).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('original save is untouched')
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe('unreadable')
})
