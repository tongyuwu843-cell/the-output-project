// Smoke test an already-running local build in a throwaway browser profile.
import { chromium, expect } from '@playwright/test'
import { dateKey, dayMs } from '../src/model.js'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1020 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(4000)
  const url = 'http://127.0.0.1:5173/'
  const res = await page.goto(url)
  expect(res.headers()['x-output-app']).toBe('local')
  await page.locator('#display-name').fill('Alex')
  await page.locator('#signin').click()
  await expect(page.locator('#sync')).toHaveText('Local preview')
  await expect(page.locator('#shared-table-body')).toContainText('No records yet')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  const manifest = await (await page.request.get(url + 'manifest.json')).json()
  expect(manifest.name).toEqual('The Output Project')
  const entries = []
  const now = Date.now()
  for (const member of ['jerry', 'jonus']) {
    const isJ = member === 'jerry'
    for (let i = 0; i < 7; i++) {
      const day = dateKey(now - dayMs * i)
      entries.push({
        id: randomUUID(),
        member,
        revision: 1,
        occurred_at: i
          ? new Date(day + (isJ ? 'T13:30:00+08:00' : 'T20:00:00+08:00')).toISOString()
          : new Date(now - 1000).toISOString(),
        steps: (isJ
          ? [8450, 9800, 10210, 6500, 9800, 8900, 11200]
          : [10210, 8900, 9400, 12200, 7500, 8700, 9500])[i],
        gym: isJ ? 45 : 60,
        reps: i ? 1 + (i % 3) : isJ ? 5 : 10,
        minutes: (isJ ? 24 : 15) + i,
        tags: isJ ? ['Local / Offline'] : ['Reddit']
      })
    }
  }
  await page.locator('#account').click()
  page.once('dialog', (d) => d.accept())
  const data = {
    format: 'output-v1',
    displayNames: { jerry: 'Alex', jonus: 'Sky' },
    entries,
    rates: { jerry: 3.5, jonus: 3.5 }
  }
  await page.locator('#pick-backup').setInputFiles({
    name: 'fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data))
  })
  await expect(page.locator('[data-key="jonus-daily"]')).toContainText('Sky')
  await expect(page.locator('#card-jerry-steps')).toHaveText('8,450')
  fs.mkdirSync('test-results', { recursive: true })
  await page.screenshot({ path: 'test-results/dashboard-preview.png' })
  await page.locator('#top-tab-math').click()
  await expect(page.locator('#sample-size')).toHaveText('12 matched day pairs')
  await expect(page.locator('#math-scatter-chart circle')).toHaveCount(12)
  await expect(page.locator('#math-regression-stats')).toContainText('Pearson')
  await page.locator('#reg-y-select').selectOption('gym')
  await page.locator('#reg-x-select').selectOption('count')
  await expect(page.locator('#math-regression-stats')).toContainText('OLS')
  await page.locator('#top-tab-dashboard').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/mobile-preview.png' })
  expect(errors).toEqual([])
  console.log(
    'Local server, app manifest, service worker, 14 entries, 12 matched date pairs and regression controls OK'
  )
} finally {
  await browser.close()
}
