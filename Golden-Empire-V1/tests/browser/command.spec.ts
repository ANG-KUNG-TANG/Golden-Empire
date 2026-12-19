import { decode } from '../integration/field-orders'
import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'

test.setTimeout(90000)
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})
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
  await expect(page.locator('.cr-treasury [title="Gold"]').first()).toHaveText('95')
  await page.reload()
  await expect(page.locator('[data-hex="A5"]')).toHaveAttribute('aria-label', /Mya Hnin/)
  await page.locator('[data-hex="I4"]').click()
  await page.locator('[data-hex="J6"]').click()
  await expect(page.locator('.cr-strike')).toContainText('Return fire')
  await page.locator('.cr-strike').click()
  await click('End turn')
  await expect(page.locator('.cr-time')).toContainText('Turn 2', { timeout: 35000 })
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
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Orders and rules' }).click()
  await page.getByRole('button', { name: 'Deploy a general' }).last().click()
  await expect(page.locator('.fl-banners .cr-submit button')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.fl-cards button').last()).toBeInViewport({ ratio: 1 })
})

test('breaching P5 still requires occupation, then level two opens with a larger map', async ({
  page,
}) => {
  const routes: Record<string, string> = JSON.parse(
    readFileSync('tests/integration/field-routes.json', 'utf8'),
  )
  const beforeCapture = routes['10/1'].split(' ').slice(0, -1).map(decode)
  await page.addInitScript((orders) => {
    const key = 'golden-empires.field.v1.3.10.1.wide'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(orders))
  }, beforeCapture)
  await page.goto('/?act=3&field=B10')
  await expect(page.locator('[data-hex]')).toHaveCount(153)
  await page.locator('[data-hex="M6"]').click()
  await page.locator('[data-hex="P5"]').click()
  await expect(page.locator('.cr-go')).toContainText('Capture P5')
  await page.locator('.cr-go').click()
  await expect(page.getByRole('heading', { name: 'Victory' })).toBeVisible()
  await page.getByRole('button', { name: /Next level/ }).click()
  await expect(page.locator('[data-hex]')).toHaveCount(162)
  await expect(page.locator('.cr-objective')).toContainText('Defend')
  await page.reload()
  await expect(page.locator('.cr-heading')).toContainText('LEVEL 2')
  await page.getByRole('button', { name: 'Back to campaign' }).click()
  await page.getByRole('link', { name: 'Main campaign' }).click()
  await expect(page.locator('.cr-map')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Campaign map · 0/4' })).toBeVisible()
})

test('assigns an officer and opens five sourced battles in each act', async ({ page }) => {
  await page.goto('/?act=5&field=B23')
  await page.getByRole('button', { name: 'Deploy a general', exact: true }).first().click()
  await expect(page.locator('.fl-cards button')).toHaveCount(6)
  await page.locator('.fl-cards button').filter({ hasText: 'Yadanar' }).click()
  await page.getByRole('button', { name: /Deploy at D7/i }).click()
  await expect(page.locator('[data-hex="D7"]')).toHaveAttribute('aria-label', /Yadanar/)
  await page.reload()
  await expect(page.locator('[data-hex="D7"]')).toHaveAttribute('aria-label', /Yadanar/)
  await page.getByRole('button', { name: 'Battle levels', exact: true }).first().click()
  await expect(page.locator('.fl-acts button')).toHaveCount(5)
  for (let i = 0; i < 5; i++) {
    await page.locator('.fl-acts button').nth(i).click()
    await expect(page.locator('.cr-list button')).toHaveCount(5)
    await expect(page.locator('.fl-record a')).toHaveAttribute('href', /^https:/)
  }
  await page.locator('.fl-acts button').first().click()
  await page.locator('.cr-list button').filter({ hasText: 'B24' }).click()
  await page.locator('.cr-stages button').first().click()
  await expect(page.locator('.cr-heading')).toContainText('B24')
})

test('a cannon volley collapses the wall and persists its ruins', async ({ page }) => {
  const routes: Record<string, string> = JSON.parse(
    readFileSync('tests/integration/field-routes.json', 'utf8'),
  )
  const before = routes['23/1'].split(' ').slice(0, 74).map(decode)
  await page.addInitScript((orders) => {
    const key = 'golden-empires.field.v1.5.23.1.wide'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(orders))
  }, before)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?act=5&field=B23')
  await page.locator('[data-hex="L5"]').click()
  await page.locator('[data-hex="O3"]').click()
  await page.locator('.cr-strike').filter({ hasText: 'Siege Wall' }).click()
  await expect(page.locator('.fl-collapse')).toBeAttached()
  await expect(page.locator('.cr-effects')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-hex="O3"]')).toHaveAttribute('aria-label', /Wall 0 HP/)
})
