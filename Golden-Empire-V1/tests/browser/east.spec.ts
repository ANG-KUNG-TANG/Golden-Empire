import { test, expect } from '@playwright/test'

test('Act IV from the pass through two agreements to the frontier, with isolated progress', async ({
  page,
}) => {
  test.setTimeout(140000)
  page.setDefaultTimeout(7000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?act=4')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const orders = async (...pairs: [number, number][]) => {
    for (const pair of pairs) {
      for (const i of pair) await page.locator('.hex').nth(i).click()
      await page.locator('.decision .primary').click()
    }
  }
  const end = () => click('End turn')
  const begin = async (n: number) => {
    await click(`Begin B${n}`)
    await click('Rally +10')
  }
  const result = async () => {
    await expect(page.getByRole('dialog')).toContainText('Victory')
    await click('Back to campaign')
  }
  await expect(page.locator('.save-strip')).toContainText('Act IV preview')
  await begin(14)
  await orders([19, 21], [10, 12], [28, 32], [32, 24])
  await end()
  await orders([12, 24], [32, 25])
  await end()
  await result()
  await begin(15)
  await orders([19, 21], [10, 11], [11, 14], [28, 31])
  await end()
  await orders([11, 23], [31, 32], [21, 23], [23, 24])
  await end()
  await orders([11, 22], [22, 24], [23, 24], [31, 32])
  await end()
  await orders([23, 24])
  await click('Meet Mekuti')
  await click('Alliance · 10 more loyalty')
  await result()
  await click('Begin B16')
  await click('Keng Tung tribute')
  await expect(page.getByRole('button', { name: 'Chiang Mai alliance' })).toBeDisabled()
  await end()
  await click('Chiang Mai alliance')
  await click('Oath · +10 loyalty')
  await end()
  await page.reload()
  await click('Resume B16')
  await expect(page.locator('.pact-streak')).toContainText('2 / 3')
  await end()
  await expect(page.getByRole('dialog')).toContainText('75 tribute gold')
  await result()
  await click('Treasury')
  await expect(page.getByText('B16 · Keng Tung · Tribute')).toBeVisible()
  await click('Campaign map')
  await begin(17)
  await orders([19, 22])
  await click('Send relief · +25 HP')
  await orders([10, 21], [37, 41], [41, 42], [28, 30])
  await end()
  await orders([22, 23], [21, 13], [41, 42], [30, 31])
  await end()
  await orders([21, 13], [31, 23])
  await end()
  await end()
  await result()
  await expect(page.locator('.purse')).toContainText('Imperial Marshal')
  await click('Workshop')
  const item = page.locator('.record').filter({ hasText: 'W06' })
  for (let i = 0; i < 3; i++) {
    await item.getByRole('button').click()
    await click('Confirm')
  }
  await expect(item).toContainText('Lv 4')
  await page.getByRole('link', { name: 'Main campaign' }).click()
  await expect(page.getByRole('button', { name: 'Campaign map · 0/4' })).toBeVisible()
})

test('Elephant training model uses both detail levels, removable harness and reduced motion', async ({
  page,
}) => {
  test.setTimeout(70000)
  await page.setViewportSize({ width: 1440, height: 860 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Armory', exact: true }).click()
  const select = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await select('Elephants')
  const stage = page.locator('.viewer canvas')
  await expect(stage).toHaveAttribute('data-weapon', 'W06', { timeout: 14000 })
  await expect(stage).toHaveAttribute('data-clip', 'still')
  await expect(stage).toHaveAttribute('data-lod', 'near')
  await expect(page.getByRole('button', { name: 'Test charge' })).toHaveCount(0)
  await select('Hide harness')
  await expect(stage).toHaveAttribute('data-weapon', 'none')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(stage).toHaveAttribute('data-lod', 'far')
  await select('Show harness')
  await expect(stage).toHaveAttribute('data-weapon', 'W06')
  await select('Infantry')
  await expect(stage).toHaveAttribute('data-weapon', 'w01-sword')
})

test('The elephant charges and returns to idle with motion enabled', async ({ page }) => {
  test.setTimeout(50000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Armory', exact: true }).click()
  await page.getByRole('button', { name: 'Elephants', exact: true }).click()
  const canvas = page.locator('.viewer canvas')
  await expect(canvas).toHaveAttribute('data-weapon', 'W06', { timeout: 15000 })
  await canvas.evaluate((el) => {
    const seen = new Set<string>()
    new MutationObserver(() => {
      const clip = el.getAttribute('data-clip')
      if (clip && (clip !== 'idle' || seen.size)) seen.add(clip)
      el.setAttribute('data-observed', [...seen].join(' '))
    }).observe(el, { attributes: true, attributeFilter: ['data-clip'] })
  })
  await page.getByRole('button', { name: 'Test charge' }).click()
  await expect(canvas).toHaveAttribute('data-observed', 'walk impact retreat idle', {
    timeout: 24000,
  })
})
