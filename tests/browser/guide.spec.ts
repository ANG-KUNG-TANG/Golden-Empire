import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const save = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const db = indexedDB.open('golden-empires-preferences')
        db.onsuccess = () => {
          const get = db.result.transaction('preferences').objectStore('preferences').get('B01')
          get.onsuccess = () => {
            resolve(get.result)
            db.result.close()
          }
          get.onerror = () => reject(get.error)
        }
        db.onerror = () => reject(db.error)
      }),
  )
test('the act picker preserves an existing B02 save and resumes an independent northern battle', async ({
  page,
}) => {
  test.setTimeout(60000)
  const click = (name: string) => button(page, name).click()
  await page.goto('/')
  await expect(button(page, 'Mission briefing')).toBeVisible()
  await page.evaluate(
    (raw) => localStorage.setItem('golden-empires:B01:pending', raw),
    readFileSync('scripts/b02-checkpoint.json', 'utf8'),
  )
  await page.reload()
  await expect(button(page, 'Campaign map · 1/4')).toBeVisible()
  const before = await save(page)
  expect(before).toBeTruthy()
  await click('Choose act')
  await link(page, 'Preview Act III').click()
  await expect(page.locator('.save-strip')).toContainText('Act III preview')
  await click('Begin B10')
  await expect(page.locator('.hex')).toHaveCount(54)
  await click('Campaign')
  await click('Choose act')
  await click('Open Act I')
  await expect(page.getByRole('dialog')).toContainText('Finish B10')
  await click('Close')
  await expect(button(page, 'Resume B10')).toBeVisible()
  await link(page, 'Main campaign').click()
  await expect(button(page, 'Campaign map · 1/4')).toBeVisible()
  await click('Choose act')
  await link(page, 'Preview Act II').click()
  await expect(button(page, 'Begin B05')).toBeVisible()
  await click('Choose act')
  await link(page, 'Preview Act III').click()
  await expect(button(page, 'Resume B10')).toBeVisible()
  await link(page, 'Main campaign').click()
  await expect(button(page, 'Campaign map · 1/4')).toBeVisible()
  expect(await save(page)).toBe(before)
})
test('all four practice scenarios and the kit checker work without writing a campaign', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const click = (name: string) => button(page, name).click()
  const feedback = page.getByRole('status')
  await page.goto('/')
  await click('Field Guide')
  await click('Depot detour')
  await expect(feedback).toContainText('3 at D2')
  await page.locator('#delay').press('End')
  await expect(feedback).toContainText('Food runs out')
  await click('Reset')
  await expect(page.locator('#delay')).toHaveValue('0')
  await click('B11 Fortifications')
  await click('Breached')
  await expect(page.locator('.figures dd').last()).toHaveText('80')
  await click('Lost')
  await expect(feedback).toContainText('Defeat')
  await click('B12 Terrain')
  await click('Spearmen · 2')
  await expect(feedback).toContainText('E4 costs 3')
  await click('Valley road')
  await expect(feedback).toContainText('Last ration')
  await click('B13 Diplomacy')
  await click('Alliance')
  await click('Grant relief')
  await expect(feedback).toContainText('boundary')
  await click('Settle boundary')
  await expect(feedback).toContainText('Ready to ratify')
  await click('After B13')
  await click('Use Oath · +10 loyalty')
  await expect(button(page, 'Oath used')).toBeDisabled()
  await expect(page.locator('.figures dd')).toHaveText(['60', '55', '60'])
  await click('Troops & gear')
  await expect(feedback).toContainText('+4 attack')
  await page.locator('.companies button').nth(1).click()
  await expect(feedback).toContainText('Requires Archers')
  await page.locator('select').first().selectOption('W08')
  await expect(feedback).toContainText('artillery crew')
  await click('Reset')
  await page.getByLabel('Item level').selectOption('3')
  await expect(feedback).toContainText('after B13')
  await page.getByLabel('Cleared through').selectOption('13')
  await expect(feedback).toContainText('+6 attack')
  await click('Use campaign values')
  await expect(feedback).toContainText('Equipment opens after B05')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await click('Generals')
  await expect(page.locator('.officer-stats dd')).toHaveText(['98', '92', '85', '97', '91', '95'])
  await click('Campaign')
  await expect(button(page, 'Mission briefing')).toBeVisible()
  expect(await save(page)).toBeUndefined()
})
test('roster links open the correct campaign screens and previews stay usable without storage', async ({
  page,
}) => {
  const click = (name: string) => button(page, name).click()
  await page.goto('/?act=3')
  await click('Generals')
  await click('Commander training')
  await expect(page.locator('.registry h2')).toHaveText('Commander training')
  await click('Troops')
  await click('Open barracks')
  await expect(page.locator('.registry h2')).toHaveText('Reserve companies')
  await click('Troops')
  await click('Equipment')
  await expect(page.locator('.registry h2')).toHaveText('Field equipment')
  await click('Choose act')
  await click('Open Act II')
  await expect(page.locator('.restoration h1')).toHaveText('The Broken Crown')
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('blocked')
      },
    }),
  )
  await page.goto('/')
  await click('Choose act')
  await expect(link(page, 'Preview Act III')).toHaveAttribute('target', '_blank')
})
