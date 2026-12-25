import { test, expect } from '@playwright/test'
import { decode } from '../integration/field-orders'
import { readFileSync } from 'node:fs'
const routes: Record<string, string> = JSON.parse(
  readFileSync('tests/integration/adaptive-routes.json', 'utf8'),
)
test.setTimeout(90000)
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})
test('Act VI is reachable from the campaign and saves the new AI turn independently', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 860 })
  await page.goto('/?classic=1')
  await page.getByRole('button', { name: 'Choose act', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Open Act VI' })).toBeVisible()
  await page.getByRole('button', { name: 'Open Act VI' }).click()
  await expect(page.locator('.cr-heading')).toContainText('B39')
  await expect(page.locator('.cr-map .battle-army')).toHaveAttribute('data-active', 'true')
  await page.getByRole('button', { name: 'Battle levels', exact: true }).first().click()
  await expect(page.locator('.cr-select')).toContainText('42 battlefields · 253 levels')
  await expect(page.locator('.cr-list button')).toHaveCount(7)
  await expect(page.locator('.cr-stages button:disabled')).toHaveCount(6)
  await page.locator('.cr-stages button').first().click()
  await page.getByRole('button', { name: 'End turn', exact: true }).click()
  await expect(page.locator('.cr-head')).toContainText('Turn 2')
  await page.goto('/?classic=1&field=B39')
  await expect(page.locator('.cr-head')).toContainText('Turn 2')
  await page.locator('.cr-objective').click()
  await expect(page.getByRole('dialog')).toContainText('Scouts’ report')
})
test('the price of rice and the last defense have distinct objectives on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?classic=1&field=B42')
  await expect(page.locator('.cr-objective')).toContainText('125 gold')
  await page.locator('.cr-heading').click()
  await page.locator('.cr-list button').filter({ hasText: 'B45' }).click()
  await expect(page.locator('.cr-stages button').last()).toContainText('Hold')
  await expect(page.locator('.cr-stages button').last()).toBeDisabled()
  await page.locator('.cr-stages button').first().click()
  await expect(page.locator('.cr-heading')).toContainText('B45')
})
test('the last level of Act V leads directly to the frontier', async ({ page }) => {
  await page.addInitScript(
    (orders) => {
      localStorage.setItem('golden-empires.field.v1.main.23.cleared', '7')
      localStorage.setItem('golden-empires.field.v1.main.23.7.adaptive', orders)
    },
    JSON.stringify(routes['23/7'].split(' ').map(decode)),
  )
  await page.goto('/?classic=1&field=B23')
  await page.getByRole('button', { name: /Next battle · B39/ }).click({ timeout: 12000 })
  await expect(page.locator('.cr-heading')).toContainText('Act VI')
})
