import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const orders = JSON.parse(
  readFileSync('tests/integration/companion-routes.json', 'utf8'),
) as Record<string, unknown[]>
test.setTimeout(90000)
test('Bagan council, treasury and irrigation persist apart from the Konbaung army', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('link', { name: 'Companion campaigns' }).click()
  await page.getByRole('link', { name: /Anawrahta/ }).click()
  const button = (name: string | RegExp) => page.getByRole('button', { name })
  await button('Convene council').click()
  await button(/Hold an audience/).click()
  await page.reload()
  await button('Resume').click()
  await expect(page.locator('.cp-court')).toContainText('Season 2')
  await button(/Hold an audience/).click()
  await button(/Open village stores/).click()
  await button('Record victory').click()
  await button('Treasury').click()
  await button(/Attack ·/).click()
  await expect(button(/Attack ·/)).toContainText('79')
  await button('Close').click()
  await button('Enter battle').click()
  await button('Irrigation').click()
  await button(/Build sluice/).click()
  await expect(page.locator('.rd-strip')).toContainText('Sluices 1/2')
  await button('+ Recruit').click()
  await expect(page.locator('.rd-list')).not.toContainText('Guns')
  await button('Close').click()
  await button('End turn').click()
  await expect(page.locator('.rd-right')).toContainText('Round 2/5')
  await page.goto('/?campaign=konbaung')
  await button('Enter battle').click()
  await expect(page.locator('.rd-name')).toContainText('K01')
  await expect(page.locator('.rd-strip')).toContainText('Guard refuge')
  await page.goto('/?campaign=bagan')
  await button('Resume').click()
  await expect(page.locator('.rd-strip')).toContainText('Sluices 1/2')
  await expect(page.locator('.rd-right')).toContainText('Round 2/5')
})
test('Thaton can be skipped on mobile and the next council opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const events: unknown[] = [
    { type: 'start' },
    ...[2, 2, 3].map((index) => ({ type: 'vote', index })),
    { type: 'accept' },
  ]
  for (const rows of [orders.A02, orders.A03])
    events.push({ type: 'start' }, ...rows.map((order) => ({ type: 'order', order })), {
      type: 'accept',
    })
  await page.goto('/?campaign=companions')
  await page.evaluate(
    (events) =>
      localStorage.setItem(
        'golden-empires.companions.v1.A',
        JSON.stringify({ version: 1, line: 'A', events }),
      ),
    events,
  )
  await page.getByRole('link', { name: /Anawrahta/ }).click()
  await page.getByRole('button', { name: 'Skip chapter' }).click()
  await page.getByRole('button', { name: 'Confirm skip' }).click()
  await page.reload()
  await expect(page.locator('h1')).toContainText('Golden Civilization')
  await page.getByRole('button', { name: 'Convene council' }).click()
  await page.getByRole('button', { name: /Foundation of an Empire/ }).click()
  await expect(page.locator('.cp-court')).toContainText('Harvest +17')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('A newer journal in another tab wins and corrupt data is preserved', async ({ page }) => {
  const key = 'golden-empires.companions.v1.A'
  await page.goto('/?campaign=bagan')
  await expect(page.locator('h1')).toContainText('Throne')
  await page.evaluate((key) => localStorage.setItem(key, 'damaged'), key)
  await page.getByRole('button', { name: 'Convene council' }).click()
  await expect(page.getByText(/updated in another tab/)).toBeVisible()
  await page.reload()
  await expect(page.locator('h1')).toContainText('Unreadable save')
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('damaged')
})
test('A resumed retreat records the final reply, epilogue and a campaign-local reset', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const events: unknown[] = []
  for (let chapter = 1; chapter <= 7; chapter++) {
    events.push(
      { type: 'start' },
      ...orders[`K0${chapter}`].map((order) => ({ type: 'order', order })),
    )
    if (chapter < 7) events.push({ type: 'accept' })
  }
  events.pop()
  await page.goto('/?campaign=companions')
  await page.evaluate((events) => {
    localStorage.setItem(
      'golden-empires.companions.v1.K',
      JSON.stringify({ version: 1, line: 'K', events }),
    )
    localStorage.setItem(
      'golden-empires.companions.v1.A',
      JSON.stringify({ version: 1, line: 'A', events: [{ type: 'start' }] }),
    )
  }, events)
  await page.goto('/?campaign=konbaung')
  await page.getByRole('button', { name: 'Resume' }).click()
  await page.getByRole('button', { name: 'End turn' }).click()
  await page.getByRole('button', { name: 'Record victory' }).click()
  await page.reload()
  await expect(page.locator('.cp-page')).toContainText('7 chapters won')
  await expect(page.locator('.cp-page')).toContainText('Ayutthaya remained uncaptured')
  await page.getByRole('button', { name: 'Reset campaign' }).click()
  await page.getByRole('button', { name: 'Confirm reset' }).click()
  await expect(page.locator('h1')).toContainText('Fall of the Old Kingdom')
  await page.goto('/?campaign=bagan')
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
})
