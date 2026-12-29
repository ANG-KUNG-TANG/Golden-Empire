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
  await page.goto('/?classic=1&act=3&field=B10')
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
  await page.locator('[data-hex="J6"]').click({ modifiers: ['Shift'] })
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
  await page.goto('/?classic=1&field=B10')
  await expect(page.locator('.cr-time')).toContainText('Turn 1')
})

test('field controls fit a phone and allow movement', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?classic=1&act=3&field=B10')
  await expect(page.locator('.cr-map')).toBeVisible()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
  await page.locator('[data-hex="C3"]').click()
  await expect(page.locator('.cr-go')).toHaveCount(0)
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
    readFileSync('tests/integration/wide-routes.json', 'utf8'),
  )
  const beforeCapture = routes['10/1'].split(' ').slice(0, -1).map(decode)
  await page.addInitScript((orders) => {
    const key = 'golden-empires.field.v1.3.10.1.wide'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(orders))
  }, beforeCapture)
  await page.goto('/?classic=1&act=3&field=B10')
  await expect(page.locator('[data-hex]')).toHaveCount(153)
  await page.locator('[data-hex="M6"]').click()
  await page.locator('[data-hex="P5"]').click({ modifiers: ['Shift'] })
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

test('assigns an officer and lists seven tactical battles in each act', async ({ page }) => {
  await page.goto('/?classic=1&act=5&field=B23')
  await page.getByRole('button', { name: 'Deploy a general', exact: true }).first().click()
  await expect(page.locator('.fl-cards button')).toHaveCount(6)
  await page.locator('.fl-cards button').filter({ hasText: 'Yadanar' }).click()
  await page.getByRole('button', { name: /Deploy at D7/i }).click()
  await expect(page.locator('[data-hex="D7"]')).toHaveAttribute('aria-label', /Yadanar/)
  await page.reload()
  await expect(page.locator('[data-hex="D7"]')).toHaveAttribute('aria-label', /Yadanar/)
  await page.getByRole('button', { name: 'Battle levels', exact: true }).first().click()
  await expect(page.locator('.fl-acts button')).toHaveCount(6)
  for (let i = 0; i < 6; i++) {
    await page.locator('.fl-acts button').nth(i).click()
    await expect(page.locator('.cr-list button')).toHaveCount(7)
    await expect(page.locator('.fl-record a')).toHaveAttribute('href', /^https:/)
  }
  await page.locator('.fl-acts button').first().click()
  await page.locator('.cr-list button').filter({ hasText: 'B29' }).click()
  await page.locator('.cr-stages button').first().click()
  await expect(page.locator('.cr-heading')).toContainText('B29')
})

for (const renderer of ['3D', 'painted'])
  test(`a cannon volley collapses the wall and persists its ruins (${renderer})`, async ({
    page,
  }) => {
    const routes: Record<string, string> = JSON.parse(
      readFileSync('tests/integration/field-routes.json', 'utf8'),
    )
    const before = routes['23/1'].split(' ').slice(0, 74).map(decode)
    await page.addInitScript((orders) => {
      const key = 'golden-empires.field.v1.5.23.1.wide'
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(orders))
    }, before)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/?classic=1&act=5&field=B23')
    const canvas = page.locator('canvas.battle-army')
    await expect(canvas).toHaveAttribute('data-active', 'true', { timeout: 18000 })
    if (renderer === 'painted') {
      await page.getByRole('button', { name: '3D troops' }).click()
      await expect(canvas).toHaveAttribute('data-active', 'false')
    }
    await page.locator('[data-hex="L5"]').click()
    // Observe the short-lived effect before firing. A busy renderer may have
    // finished the entire collapse before Playwright's next polling interval.
    const observed = await page.locator('.cr-map').evaluateHandle((map) => {
      const result = { collapse: false }
      const watch = new MutationObserver((records) => {
        // WebGL draws debris on the canvas and suppresses the painted blast.
        if (map.querySelector('canvas.battle-army[data-active="true"][data-action="fall"]')) {
          result.collapse = true
          watch.disconnect()
          return
        }
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (
              node instanceof Element &&
              (node.matches('.fl-collapse') || node.querySelector('.fl-collapse'))
            ) {
              result.collapse = true
              watch.disconnect()
              return
            }
          }
        }
      })
      watch.observe(map, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-action'],
      })
      return result
    })
    await page.locator('[data-hex="O3"]').click()
    await expect(page.locator('.cr-strike')).toHaveCount(0)
    await expect
      .poll(async () => (await observed.jsonValue()).collapse, { timeout: 12000 })
      .toBe(true)
    await observed.dispose()
    await expect(canvas).toHaveAttribute('data-active', String(renderer === '3D'))
    await expect(page.locator('.cr-effects')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('[data-hex="O3"]')).toHaveAttribute('aria-label', /Wall 0 HP/)
  })

test('all six acts show their own painting and matching commander controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  const art = new Set<string>()
  for (const [i, mission] of ['B01', 'B06', 'B10', 'B14', 'B23', 'B39'].entries()) {
    await page.goto(`/?classic=1&field=${mission}`)
    const field = page.locator(`.cr-shell[data-court="${i + 1}"]`)
    await expect(field.locator('.royal-waters')).toBeVisible()
    await expect(field.locator('.cr-id .court-heroes')).toBeInViewport()
    await expect(field.locator('.cr-map .battle-army')).toHaveAttribute('data-active', 'true')
    await expect(field.locator('.cr-map .regalia').first()).toBeHidden()
    await expect(field.getByRole('button', { name: 'End turn', exact: true })).toBeInViewport()
    art.add(
      await field.locator('.royal-panorama').evaluate((el) => {
        const css = getComputedStyle(el)
        return css.backgroundImage + css.backgroundPosition
      }),
    )
    expect(
      await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]),
    ).toEqual([1440, 810])
  }
  expect(art.size).toBe(6)
})

test('a single enemy tap moves D5 into range of G3, fires once and reloads both orders', async ({
  page,
}) => {
  await page.goto('/?classic=1&field=B04')
  const cell = (id: string) => page.locator(`[data-hex="${id}"]`)
  await cell('D5').click()
  await expect(cell('G3')).toHaveAttribute('data-strike', 'approach')
  await cell('G3').click()
  await expect(page.locator('.cr-go, .cr-strike')).toHaveCount(0)
  await expect(cell('E5')).toHaveAttribute('aria-label', /Min Htet/)
  const read = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem('golden-empires.field.v1.main.4.1.adaptive') || '[]'),
    )
  const orders = await read()
  expect(orders.map((a: { op: string }) => a.op)).toEqual(['move', 'attack'])
  const label = await cell('G3').getAttribute('aria-label')
  await cell('G3').click()
  expect(await read()).toEqual(orders)
  await page.reload()
  await expect(cell('E5')).toHaveAttribute('aria-label', /Min Htet/)
  expect(await cell('G3').getAttribute('aria-label')).toEqual(label)
})

test('direct attacks on the phone skip movement when the target is already in range', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?classic=1&field=B04')
  const target = page.locator('[data-hex="F5"]')
  await expect(target).toHaveAttribute('data-strike', 'attack')
  await target.click()
  const orders = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('golden-empires.field.v1.main.4.1.adaptive') || '[]'),
  )
  expect(orders).toEqual([expect.objectContaining({ op: 'attack' })])
})

test('a completed Reed ford opens the next battle in campaign order', async ({ page }) => {
  const routes = JSON.parse(readFileSync('tests/integration/field-routes.json', 'utf8'))
  await page.addInitScript(
    (orders) => {
      localStorage.setItem('golden-empires.field.v1.main.29.cleared', '5')
      localStorage.setItem('golden-empires.field.v1.main.29.5.regional', orders)
    },
    JSON.stringify(routes['29/5'].split(' ').map(decode)),
  )
  await page.goto('/?classic=1&field=B29')
  await page.getByRole('button', { name: /Next battle · B02/ }).click({ timeout: 10000 })
  await expect(page.locator('.cr-heading')).toContainText('B02')
})
