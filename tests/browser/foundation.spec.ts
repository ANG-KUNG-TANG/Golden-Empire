import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test('loads real Wasm with the right MIME type, opens B01 and clears selection', async ({
  page,
}) => {
  const wasm = page.waitForResponse((r) => r.url().endsWith('.wasm'))
  await page.goto('/')
  const response = await wasm
  expect(response.ok()).toBeTruthy()
  expect(response.headers()['content-type']).toContain('application/wasm')
  await button(page, 'Mission briefing').click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('Escort the supply column to safety.')
  await expect(modal).toContainText('Complete the movement tutorial.')
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await button(page, 'Mission briefing').click()
  await button(page, 'Close').click()
  await button(page, 'View general').click()
  await expect(modal.locator('dd')).toHaveText(['98', '92', '85', '97', '91', '95'])
  await button(page, 'Close').click()
  expect(
    await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.endsWith('.glb')),
    ),
  ).toBe(false)
})

test('loads the rig, plays the sword clip, swaps each kit, resizes and returns', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await button(page, 'Mission briefing').click()
  await button(page, 'Inspect equipment').click()
  const model = page.locator('canvas')
  await expect(model).toHaveAttribute('data-weapon', 'w01-sword')
  await button(page, 'Test swing').click()
  await expect(model).toHaveAttribute('data-clip', 'attack_melee')
  await expect(model).toHaveAttribute('data-clip', 'idle')
  await button(page, 'Hide weapon').click()
  await expect(model).toHaveAttribute('data-weapon', 'none')
  await button(page, 'Show weapon').click()
  await button(page, 'Spearmen').click()
  await expect(model).toHaveAttribute('data-weapon', 'kit-spear')
  await button(page, 'Archers').click()
  await expect(model).toHaveAttribute('data-weapon', 'kit-bow')
  for (const name of ['Zoom in', 'Rotate left', 'Rotate right', 'Zoom out', 'Reset view'])
    await button(page, name).click()
  const width = await model.evaluate((c) => c.clientWidth)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => model.evaluate((c) => c.clientWidth)).toBeLessThan(width)
  await button(page, 'Campaign').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(model).toHaveCount(0)
  expect(errors).toEqual([])
})

test('illustration and motion preferences persist without restoring mission progress', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Settings').click()
  await page.getByLabel('Reduce motion').check()
  await page.getByLabel('Use illustration instead of 3D').check()
  await button(page, 'Close').click()
  await page.reload()
  await button(page, 'Armory').click()
  await expect(page.getByRole('status')).toHaveText('Illustration mode')
  await button(page, 'Settings').click()
  await expect(page.getByLabel('Reduce motion')).toBeChecked()
  await page.getByLabel('Use illustration instead of 3D').uncheck()
  await button(page, 'Close').click()
  await expect(page.locator('canvas')).toHaveAttribute('data-clip', 'still')
  await expect(button(page, 'Test swing')).toHaveCount(0)
})
test('a missing GLB falls back, retry reloads and context loss keeps kit controls', async ({
  page,
}) => {
  await page.route('**/w01_sword*.glb', (route) => route.abort(), { times: 1 })
  await page.goto('/')
  await button(page, 'Armory').click()
  await expect(page.getByRole('status')).toContainText('3D unavailable')
  await button(page, 'Retry 3D').click()
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-weapon', 'w01-sword')
  await canvas.evaluate((element) =>
    element.dispatchEvent(new Event('webglcontextlost', { cancelable: true })),
  )
  await expect(page.getByRole('status')).toContainText('3D unavailable')
  await button(page, 'Spearmen').click()
  await expect(page.getByText('Training spear')).toBeVisible()
})
test('no WebGL2 or IndexedDB still permits browsing on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get: () => {
        throw new Error('disabled')
      },
    })
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null })
  })
  await page.goto('/')
  await expect(button(page, 'Mission briefing')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await button(page, 'Settings').click()
  await expect(page.getByRole('dialog')).toContainText('session only')
  await button(page, 'Close').click()
  await button(page, 'Armory').click()
  await expect(page.getByRole('status')).toContainText('3D unavailable')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})
test('a failed engine download can be retried', async ({ page }) => {
  await page.route('**/*.wasm', (route) => route.abort(), { times: 1 })
  await page.goto('/')
  await button(page, 'Retry').click()
  await expect(button(page, 'Mission briefing')).toBeVisible()
})
