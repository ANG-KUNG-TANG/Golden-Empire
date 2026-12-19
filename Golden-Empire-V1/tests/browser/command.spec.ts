import { decode } from '../integration/field-orders'
import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })
test('B10 recruits, deploys a general, trades naval fire and resumes on a new turn', async ({
  page,
}) => {
  await page.goto('/?act=3&field=B10')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('.cr-heading')).toContainText('B10')
  await click('Recruit')
  await page.locator('.cr-choice').filter({ hasText: 'City' }).click()
  await click('Add Archers')
  await page.locator('.cr-leaders button').filter({ hasText: 'Mya Hnin' }).click()
  await page.locator('.cr-submit button').click()
  await expect(page.locator('.cr-id')).toContainText('Mya Hnin')
  await expect(page.locator('.cr-treasury [title="Gold"]').first()).toHaveText('60')
  await page.reload()
  await expect(page.locator('[data-hex="A4"]')).toHaveAttribute('aria-label', /Mya Hnin/)
  await page.locator('[data-hex="G3"]').click()
  await page.locator('[data-hex="G5"]').click()
  await expect(page.locator('.cr-strike')).toContainText('Return fire')
  await page.locator('.cr-strike').click()
  await click('End turn')
  await expect(page.locator('.cr-time')).toContainText('Turn 2')
  await page.reload()
  await expect(page.locator('.cr-time')).toContainText('Turn 2')
  await click('Armory')
  await expect(page.locator('.cr-cards button')).toHaveCount(8)
  await click('Close')
  await click('Orders and rules')
  await click('Battle rules')
  await click('Defensive Hold')
  await expect(page.locator('.wt-inspect h2')).toHaveText(/Defensive hold/i)
  await click('Enemy AI')
  await expect(page.locator('.wt-inspect h2')).toHaveText(/Scan for targets/i)
  await page.goto('/?field=B10')
  await expect(page.locator('.cr-time')).toContainText('Turn 1')
})

test('field controls fit a phone and allow movement', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?act=3&field=B10')
  await expect(page.locator('.cr-map')).toBeVisible()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
  await page.locator('[data-hex="C3"]').click()
  await page.locator('.cr-go').click()
  await expect(page.locator('.cr-id')).toContainText('C3')
  await page.getByRole('button', { name: 'Recruit', exact: true }).click()
  await page.locator('.cr-choice').first().click()
  await expect(page.locator('.cr-submit button')).toBeInViewport()
})

test('breaching K4 still requires occupation, then level two opens with a larger map', async ({
  page,
}) => {
  const routes: Record<string, string> = JSON.parse(
    readFileSync('tests/integration/field-routes.json', 'utf8'),
  )
  const beforeCapture = routes['10/1'].split(' ').slice(0, -1).map(decode)
  await page.addInitScript((orders) => {
    const key = 'golden-empires.field.v1.3.10.1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(orders))
  }, beforeCapture)
  await page.goto('/?act=3&field=B10')
  await expect(page.locator('[data-hex]')).toHaveCount(84)
  await page.locator('[data-hex="K4"]').click()
  await expect(page.locator('.cr-go')).toContainText('Capture K4')
  await page.locator('.cr-go').click()
  await expect(page.getByRole('heading', { name: 'Victory' })).toBeVisible()
  await page.getByRole('button', { name: /Next level/ }).click()
  await expect(page.locator('[data-hex]')).toHaveCount(91)
  await expect(page.locator('.cr-objective')).toContainText('Defend')
  await page.reload()
  await expect(page.locator('.cr-heading')).toContainText('LEVEL 2')
  await page.getByRole('button', { name: 'Back to campaign' }).click()
  await page.getByRole('link', { name: 'Main campaign' }).click()
  await expect(page.locator('.cr-map')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Campaign map · 0/4' })).toBeVisible()
})
