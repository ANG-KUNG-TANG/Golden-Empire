import { test, expect } from '@playwright/test'

test('B24 uses a single naval shot, then keeps its damage after a renderer change', async ({
  page,
}) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const now = Date.now()
  await page.clock.install({ time: new Date(now) })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?field=B24')
  const canvas = page.locator('.roads canvas.battle-army')
  await expect(canvas).toHaveAttribute('data-active', 'true', { timeout: 30000 })
  await page.clock.pauseAt(new Date(now + 120000))
  const ship = page.locator('[data-hex="D9"]')
  const target = page.locator('[data-hex="J9"]')
  await ship.click()
  await expect(target).toHaveAttribute('data-strike', 'approach')
  await target.click()
  await expect(canvas).toHaveAttribute('data-action', 'march')
  await page.clock.fastForward(1500)
  await expect(canvas).toHaveAttribute('data-action', 'hit')
  await page.clock.fastForward(380)
  await expect(page.locator('.cr-effects .fl-trail')).toHaveCount(0)
  await expect(page.locator('.cr-effects strong.hit')).toHaveText('−37')
  await page.clock.fastForward(740)
  await expect(canvas).toHaveAttribute('data-action', 'idle')
  await expect(target).toHaveAccessibleName(/Boat 63 HP/)
  await page.getByRole('button', { name: '3D troops' }).click()
  await expect(page.locator('.barrier-outline').first()).toBeVisible()
  await expect(target).toHaveAccessibleName(/Boat 63 HP/)
  expect(errors).toEqual([])
})
