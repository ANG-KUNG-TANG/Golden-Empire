import { test, expect } from '@playwright/test'
test.setTimeout(65000)

test('a 3D direct attack marches, strikes, and restores its two orders when switching renderers', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?classic=1&field=B04')
  const canvas = page.locator('canvas.battle-army')
  await expect(canvas).toHaveAttribute('data-active', 'true', { timeout: 18000 })
  const stages = await canvas.evaluateHandle((el) => {
    const sequence: string[] = []
    new MutationObserver(() => sequence.push(el.getAttribute('data-action') ?? '')).observe(el, {
      attributes: true,
      attributeFilter: ['data-action'],
    })
    return sequence
  })
  await page.locator('[data-hex="G3"]').click()
  await expect(page.locator('[data-hex="G3"]')).toHaveAttribute('aria-label', /166 HP/, {
    timeout: 20000,
  })
  await expect(canvas).toHaveAttribute('data-action', 'idle', { timeout: 20000 })
  const log = await stages.jsonValue()
  expect(log[0]).toBe('march')
  expect(log).toContain('hit')
  expect(log.at(-1)).toBe('idle')
  const toggle = page.getByRole('button', { name: '3D troops' })
  await toggle.click()
  await expect(page.locator('.cr-map .regalia').first()).toBeVisible()
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(canvas).toHaveAttribute('data-active', 'true', { timeout: 16000 })
  await expect(page.locator('[data-hex="E5"]')).toHaveAttribute('aria-label', /Min Htet/)
  await expect(page.locator('[data-hex="G3"]')).toHaveAttribute('aria-label', /166 HP/)
  expect(errors).toEqual([])
})

test('story armies move independently during idle and recover painted troops on context loss', async ({
  page,
}) => {
  await page.goto('/#battle')
  const canvas = page.locator('canvas.battle-army')
  await expect(canvas).toHaveAttribute('data-active', 'true', { timeout: 15000 })
  const draws = await canvas.evaluate(async (node) => {
    const gl = (node as HTMLCanvasElement).getContext('webgl2')
    if (!gl) return []
    const counts: number[] = []
    const draw = gl.drawElementsInstanced.bind(gl)
    gl.drawElementsInstanced = (...args) => {
      counts.push(args[4])
      draw(...args)
    }
    await new Promise((resolve) => setTimeout(resolve, 1450))
    return counts
  })
  expect(draws.some((v) => v > 100)).toBeTruthy()
  await canvas.evaluate((el) => el.dispatchEvent(new Event('webglcontextlost')))
  await expect(canvas).toBeHidden()
  await expect(page.getByRole('button', { name: '3D troops' })).toBeDisabled()
  await expect(page.locator('.hex')).toHaveCount(54)
})

test('unavailable WebGL preserves the painted battlefield and one-click commands', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, name: string, ...args: unknown[]) {
        return name === 'webgl2' ? null : Reflect.apply(original, this, [name, ...args])
      },
    })
  })
  await page.goto('/?classic=1&field=B04')
  await expect(page.getByRole('button', { name: '3D troops' })).toBeDisabled()
  await expect(page.locator('.cr-map .regalia').first()).toBeVisible()
  await page.locator('[data-hex="G3"]').click()
  await expect(page.locator('[data-hex="E5"]')).toHaveAttribute('aria-label', /Min Htet/)
})
