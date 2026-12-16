import { preview } from 'vite'
import { chromium, expect } from '@playwright/test'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const file = process.argv[2]
const app = file
  ? null
  : await preview({
      build: { outDir: process.env.TEST_DIST || 'dist' },
      preview: { host: '127.0.0.1', port: 0 }
    })
const url = file ? pathToFileURL(file).href : app.resolvedUrls.local[0]
const dir = file ? 'test-results/portable' : 'test-results'
const externalRequests = []
const browser = await chromium.launch({ channel: 'chrome', headless: true })
async function newContext(options) {
  const context = await browser.newContext({ ...options, offline: !!file })
  if (file)
    context.on('request', (req) => {
      if (/^https?:/.test(req.url())) externalRequests.push(req.url())
    })
  return context
}
try {
  const ctx = await newContext({ viewport: { width: 1440, height: 960 }, locale: 'en-US' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 220))
  })
  page.setDefaultTimeout(4000)
  await page.goto(url)
  await page.locator('#display-name').waitFor()
  if (file) {
    const loaded = await page.locator('#modal').evaluate(async (modal) => {
      const src = getComputedStyle(modal).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]
      if (!src?.startsWith('data:image/')) return false
      const image = new Image()
      image.src = src
      await image.decode()
      return image.naturalWidth > 0
    })
    expect(loaded).toBe(true)
  }
  fs.mkdirSync(dir, { recursive: true })
  await page.screenshot({ path: dir + '/login.png' })
  await page.locator('#display-name').fill('Alex')
  await page.locator('#signin').click()
  await expect(page.locator('#account')).toContainText('Alex')
  console.log((await page.locator('body').innerText()).slice(0, 360))
  await expect(page.locator('body')).toHaveClass(/ready/)
  const shot = (name) => page.screenshot({ path: dir + '/' + name + '.png' })
  const tap = (sel) => page.locator(sel).click()
  const input = (id, v) => page.locator('#' + id).fill(String(v))
  const check = (sel, text) => expect(page.locator(sel)).toContainText(text)
  await shot('desktop')
  if (file) {
    await check('#sync', 'Offline')
    await tap('#notif-bell-btn')
    await check('#panel', 'Keep the file open')
    await tap('#back')
    expect(await page.evaluate(() => [...document.images].every((img) => img.naturalWidth > 0))).toBe(true)
  }
  await tap('#timer-toggle-btn')
  await page.waitForTimeout(1100)
  await page.reload()
  await check('#timer-status-text', 'Running')
  await tap('#timer-toggle-btn')
  await tap('[onclick="resetTimer()"]')

  const bottle = page.locator('[data-key="jerry-daily"]')
  const levels = async (full, current) => {
    await expect(bottle).toHaveAttribute('data-current', String(current))
    await expect(bottle.locator('.full-bottle')).toHaveCount(full)
  }
  await expect(page.locator('#ml-per-rep-select, #milk-bottles-container button')).toHaveCount(0)
  await input('input-steps', 12000)
  await tap('#save-steps')
  await check('#card-jerry-steps', '12,000')
  await levels(0, 0)
  await input('input-squeeze-count', 1)
  await tap('#submit-log-btn')
  await check('#card-jerry-duration', '0 mins')
  await levels(0, 3.5)
  await input('input-steps', 8000)
  await input('input-gym-time', 60)
  await input('input-squeeze-count', 2)
  await input('input-squeeze-duration', 20)
  await tap('#platform-pills button:first-child')
  await tap('#submit-log-btn')
  await check('#card-jerry-milk-pill', '10.5')
  await check('#card-jerry-steps', '12,000')
  await page.reload()
  await check('#card-jerry-steps', '12,000')
  await tap('#shared-table-body button')
  await page.getByText('Edit steps', { exact: true }).click()
  await input('input-steps', 9000)
  await tap('#save-steps')
  await levels(0, 10.5)
  await tap('#prev-day')
  await input('input-steps', 3210)
  await tap('#save-steps')
  await check('#card-jerry-steps', '9,000')
  await tap('#remove-steps')
  await tap('#clear-total')
  await tap('#step-today')
  await expect(page.locator('#input-steps')).toHaveValue('9000')
  await input('input-squeeze-count', 2)
  await tap('#submit-log-btn')
  await levels(1, 2.5)
  await page.reload()
  await levels(1, 2.5)
  await tap('#tank-period-weekly')
  await expect(page.locator('[data-key="jerry-weekly"]')).toHaveAttribute('data-current', '17.5')
  await tap('#tank-period-daily')
  await tap('#bottle-mode-combined')
  await expect(page.locator('#milk-bottles-container button')).toHaveCount(0)
  await input('input-squeeze-count', 25)
  await tap('#submit-log-btn')
  await expect(page.locator('[data-key="combined-daily"] .full-bottle')).toHaveCount(3)
  await expect(page.locator('[data-key="combined-daily"]')).toHaveAttribute('data-current', '15')
  await tap('#bottle-mode-dual')
  await levels(7, 0)
  await tap('#shared-table-body button')
  await page.locator('#panel .feed').filter({ hasText: '25 × Squeeze' }).getByText('Edit entry').click()
  await input('input-squeeze-count', 9)
  await tap('#submit-log-btn')
  await levels(3, 4)
  await tap('#shared-table-body button')
  await page.locator('#panel .feed').filter({ hasText: '9 × Squeeze' }).getByText('Edit entry').click()
  await tap('#edit-actions button:last-child')
  await tap('#delete-now')
  await levels(1, 2.5)
  await check('#card-jerry-steps', '9,000')
  await tap('#account')
  await tap('#rename')
  await input('display-name', '小明')
  await tap('#save-name')
  await check('#account', '小明')
  await check('#card-jerry-steps', '9,000')
  await levels(1, 2.5)
  const download = page.waitForEvent('download')
  await tap('[onclick="exportCSV()"]')
  const csv = fs.readFileSync(await (await download).path(), 'utf8')
  expect(csv).toContain('小明')
  await tap('#account')
  const dl = page.waitForEvent('download')
  await tap('#backup')
  const backupPath = await (await dl).path()
  const saved = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
  expect(saved.entries.length).toEqual(4)
  expect(saved.displayNames.jerry).toEqual('小明')
  const second = await ctx.newPage()
  await second.goto(url)
  await expect(second.locator('#display-name')).toHaveValue('小明')
  await second.locator('#signin').click()
  await expect(second.locator('#account')).toContainText('小明')
  await expect(second.locator('#card-jerry-steps')).toHaveText('9,000')
  await tap('#switch-profile')
  await input('display-name', '小明')
  await tap('#signin')
  await check('#notice', 'roommate')
  await input('display-name', 'Sky')
  await tap('#signin')
  await check('#account', 'Sky')
  await expect(second.locator('[data-key="jonus-daily"]')).toContainText('Sky')
  expect(await page.locator('body').innerText()).not.toMatch(/Jerry|Jonus/i)
  await check('#shared-table-body', 'Read-Only')
  await tap('#shared-table-body button')
  await expect(page.getByText('Edit entry')).toHaveCount(0)
  await tap('#back')
  await input('input-squeeze-count', 10)
  await tap('#submit-log-btn')
  await check('#card-jonus-milk-pill', '35.0')
  await check('#card-jerry-milk-pill', '17.5')
  await expect(page.locator('[data-key="jonus-daily"] .full-bottle')).toHaveCount(2)
  await check('#card-jonus-steps', '0')
  await tap('#pk-dim-milk')
  await tap('#card-jerry-action-btn')
  await check('#activity-feed', 'Sent a nudge')
  await expect(second.locator('#card-jonus-milk-pill')).toContainText('35.0')
  await expect(second.locator('#activity-feed')).toContainText('Sent a nudge')
  await second.close()
  await page.waitForTimeout(3150)
  await page.evaluate(() => scrollTo(0, 0))
  await shot('both')
  await tap('#top-tab-math')
  await check('#math-regression-stats', '')
  await shot('math')
  expect(await page.locator('body').innerText()).not.toMatch(/Jerry|Jonus/i)
  await tap('#top-tab-dashboard')
  for (const width of [1280, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(250)
    await shot('width' + width)
    console.log(width, await page.evaluate(() => document.documentElement.scrollWidth))
  }
  await page.getByText('Math Lab', { exact: true }).click()
  await shot('math-mobile')
  await tap('#mobile-tab-dashboard')
  await tap('#filter-tab-jonus')
  await tap('#shared-table-body button')
  await tap('#edit-0')
  await tap('#edit-actions button:last-child')
  await tap('#delete-now')
  await check('#card-jonus-squeeze', '0')
  await tap('[onclick="scrollToSection(\'section-logger\')"]')
  await input('input-squeeze-count', 1)
  await input('input-squeeze-duration', 15)
  await input('when', '2025-01-04 11:34')
  await tap('#submit-log-btn')
  await check('#shared-table-body', '2025-01-04')
  await tap('#mobile-tab-math')
  await check('#sample-size', '0 matched')
  const restored = await newContext()
  const p2 = await restored.newPage()
  await p2.goto(url)
  if (!file) {
    await p2.locator('#display-name').fill('小明')
    await p2.locator('#signin').click()
    await p2.locator('#account').click()
  }
  await expect(p2.locator('#restore')).toBeVisible()
  p2.once('dialog', (d) => d.accept())
  await p2.locator('#pick-backup').setInputFiles({
    name: 'output.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(saved))
  })
  if (file) {
    await expect(p2.locator('#display-name')).toHaveValue('小明')
    await p2.locator('#signin').click()
  }
  await expect(p2.locator('#card-jerry-steps')).toHaveText('9,000')
  await restored.close()
  // An existing browser with two old combined records must upgrade only once.
  const old = await newContext()
  const migrated = await old.newPage()
  await migrated.addInitScript(() => {
    // Login reloads the page before migration. Seed the old browser only once.
    if (Object.keys(localStorage).some((key) => key.startsWith('top:local:entry:'))) return
    for (const steps of [3000, 5000]) {
      const id = crypto.randomUUID()
      localStorage.setItem(
        'top:local:entry:' + id,
        JSON.stringify({
          id,
          member: 'jerry',
          revision: 1,
          steps,
          reps: 1,
          minutes: 10,
          gym: 0,
          tags: [],
          occurred_at: new Date().toISOString()
        })
      )
    }
  })
  await migrated.goto(url)
  await migrated.locator('#display-name').fill('Robin')
  await migrated.locator('#signin').click()
  await expect(migrated.locator('#input-steps')).toHaveValue('8000')
  await expect(migrated.locator('#card-jerry-squeeze')).toHaveText('2')
  await migrated.locator('#input-steps').fill('8300')
  await migrated.locator('#save-steps').click()
  await expect(migrated.locator('#card-jerry-steps')).toHaveText('8,300')
  await migrated.reload()
  await expect(migrated.locator('#input-steps')).toHaveValue('8300')
  await expect(migrated.locator('#card-jerry-squeeze')).toHaveText('2')
  await migrated.locator('#input-gym-time').fill('42')
  await migrated.locator('#submit-log-btn').click()
  await expect(migrated.locator('#card-jerry-milk-pill')).toHaveText('7.0 mL')
  await expect(migrated.locator('#card-jerry-steps')).toHaveText('8,300')
  await old.close()
  await tap('#stealth-toggle-btn')
  await expect(page.locator('body')).toHaveClass(/stealth-active/)
  await tap('#stealth-toggle-btn')
  await tap('#account')
  await tap('#exit')
  await page.locator('#slot-1').click()
  await expect(page.locator('#display-name')).toHaveValue('Sky')
  await shot('login-mobile')
  await tap('#signin')
  await check('#account', 'Sky')
  expect(errors).toEqual([])
  expect(externalRequests).toEqual([])
  console.log('Browser checks passed')
} finally {
  await browser.close()
  await app?.close()
}
