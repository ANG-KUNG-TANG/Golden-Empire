import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const checkpoint = JSON.parse(readFileSync('scripts/b02-checkpoint.json', 'utf8'))
test('Act I checkpoint, ranged combat, crossing, defense and codex', async ({ page }) => {
  test.setTimeout(100000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const click = async (name: string) => button(name).click()
  await click('Campaign map · 0/4')
  await expect(page.locator('.mission-list button').nth(1)).toBeDisabled()
  await page.evaluate(
    (raw) => localStorage.setItem('golden-empires:B01:pending', raw),
    JSON.stringify(checkpoint),
  )
  await page.goto('/#battle')
  await page.reload()
  const cell = async (n: number) => page.locator('.hex').nth(n).click()
  const order = async (a: number, b: number) => {
    await cell(a)
    await cell(b)
    await page.locator('.decision .primary').click()
  }
  const end = () => click('End turn')
  const next = async () => {
    await click('Back to campaign')
    await click('Begin mission')
  }
  await click('Rally +10')
  await expect(page.locator('.rally')).toBeDisabled()
  await order(29, 41)
  await end()
  await order(29, 31)
  await order(22, 13)
  await end()
  await order(29, 13)
  await next()
  await order(20, 22)
  await order(28, 21)
  await order(10, 20)
  await end()
  for (let i = 0; i < 2; i++) {
    await order(20, 23)
    await order(22, 23)
    await end()
  }
  await order(22, 25)
  await order(21, 22)
  await end()
  await order(25, 26)
  await next()
  await cell(19)
  await expect(page.locator('.mentor')).toContainText('Tabinshwehti')
  await click('Return to battle')
  await order(20, 21)
  await order(29, 30)
  await end()
  await end()
  await expect(page.getByRole('dialog')).toContainText('W09')
  await click('Back to campaign')
  await page.locator('.codex summary').click()
  await expect(page.locator('.codex')).toContainText('✓ B04')
})
