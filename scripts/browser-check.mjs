// Drives the production build (npm run build first) in Microsoft Edge at phone width.
// It is served from a subpath, like GitHub Pages. Run with: npm run check:browser
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright-core'

const OUT = '.browser-check'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }

async function serve() {
  const site = { newVersion: false }
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname
    if (!path.startsWith('/repo-name/')) return res.writeHead(404).end()
    try {
      const file = normalize(path.slice('/repo-name/'.length) || 'index.html')
      let body = await readFile(join('dist', file))
      if (site.newVersion && file === 'sw.js') body = Buffer.concat([body, Buffer.from('\n// new version')])
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body)
    } catch { res.writeHead(404).end() }
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return { site, url: `http://localhost:${server.address().port}/repo-name/`, stop: () => new Promise((r) => { server.close(r); server.closeAllConnections() }) }
}

await mkdir(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
const problems = []

async function open(server, name, { date, width = 390, height = 844, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, timezoneId: 'Asia/Manila', isMobile: true, hasTouch: true, deviceScaleFactor: 2, ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('console', (m) => m.type() === 'error' && problems.push(`${name}: ${m.text()}`))
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`))
  page.on('request', (r) => !r.url().startsWith(server.url) && !/^(blob|data):/.test(r.url()) && problems.push(`${name}: outside request ${r.url()}`))
  if (date) await page.clock.install({ time: new Date(`${date}+08:00`) })
  await page.goto(server.url)
  await page.getByRole('navigation').waitFor()
  return { page, context }
}

const tab = (page, name) => page.getByRole('navigation').getByRole('button', { name }).click()
const shot = async (page, name) => { await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/${name}.png` }) }
const main = (page, text) => page.getByTestId('main-number').filter({ hasText: new RegExp(`^${text.replace(/[.$]/g, '\\$&')}$`) }).waitFor()
const type = async (page, digits) => { for (const d of digits) await page.getByRole('group', { name: 'Keypad' }).getByRole('button', { name: d === '.' ? 'Decimal point' : d, exact: true }).click() }
async function add(page, digits, category, { note, date } = {}) {
  await page.getByRole('button', { name: 'Add expense' }).click()
  const sheet = page.getByRole('dialog')
  await type(page, digits)
  await sheet.getByRole('radio', { name: category }).click()
  if (note) await sheet.getByLabel('Note (optional)').fill(note)
  if (date) await sheet.getByLabel('Date').fill(date)
  await sheet.getByRole('button', { name: 'Add expense' }).click()
  await sheet.waitFor({ state: 'hidden' })
}
/** ₱1,000 that arrived on Jan 5 and must last 10 days: ₱100 a day. */
const plan = { until: '2026-01-14', setAside: [], savings: 0, waiting: [] }
const money = (id, date, amount, note = '') => ({ id, date, amount, note, createdAt: 1 })
const oneGive = [money('i', '2026-01-05', 100000, '1st give')]
const expense = (id, date, amount, category = 'Food', note = '') => ({ id, date, amount, category, note, createdAt: 1 })
async function load(page, p, expenses, incomes = oneGive) {
  await tab(page, 'Money')
  await page.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'self-daily-budget-planner', version: 3, exportedAt: '', plan: p, incomes, expenses })) })
  await page.getByRole('alertdialog').getByRole('button', { name: 'Replace' }).click()
  await page.getByText('Backup imported').last().waitFor()
  await tab(page, 'Today')
}
async function addMoney(page, digits, days, note) {
  await page.getByRole('main').getByRole('button', { name: 'Add money' }).click()
  await finishMoney(page, digits, days, note)
}
async function finishMoney(page, digits, days, note) {
  const sheet = page.getByRole('dialog')
  await type(page, digits)
  if (note) await sheet.getByLabel('Note (optional)').fill(note)
  if (days) await sheet.getByRole('button', { name: `${days} days`, exact: true }).click()
  await sheet.getByRole('button', { name: 'Add money' }).click()
  await sheet.waitFor({ state: 'hidden' })
}

const scenarios = {
  async records() {
    const server = await serve()
    const { page, context } = await open(server, 'records', { date: '2026-01-05T09:00:00' })
    await page.getByText('Add the money you have').waitFor()
    await page.getByText('Yuki', { exact: true }).waitFor()
    await shot(page, '1-first-open')
    await page.getByRole('button', { name: 'Add money' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Add money' }).click()
    await page.getByText('Enter an amount.').waitFor()
    await type(page, '1400')
    await page.getByText('About ₱200.00 a day for 7 days').waitFor()
    await shot(page, '2-add-money')
    await page.getByRole('dialog').getByRole('button', { name: 'Add money' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await main(page, '₱200.00')

    await page.getByRole('button', { name: 'Add expense' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Add expense' }).click()
    await page.getByText('Choose a category.').waitFor()
    await type(page, '45.5')
    await page.getByRole('radio', { name: 'Food' }).click()
    assert.equal(await page.getByText(/Enter an amount|Choose a category/).count(), 0, 'errors clear once fixed')
    await page.getByLabel('Note (optional)').fill('<b>Lunch</b>')
    await shot(page, '3-add-expense')
    await page.getByRole('dialog').getByRole('button', { name: 'Add expense' }).dblclick()
    await main(page, '₱154.50')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal(await page.getByRole('listitem').count(), 1, 'a double tap saves once')
    await page.getByText('<b>Lunch</b>').waitFor()
    await add(page, '20', 'Transport')
    await main(page, '₱134.50')
    await shot(page, '4-today')

    await page.getByRole('button', { name: /Transport/ }).click()
    const amount = page.getByRole('dialog').getByLabel('Amount in pesos')
    assert.equal(await amount.inputValue(), '20')
    await amount.fill('30.25')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await main(page, '₱124.25')

    await page.getByRole('button', { name: /Transport/ }).click()
    await page.getByRole('button', { name: 'Delete expense' }).click()
    await shot(page, '5-confirm-delete')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    await main(page, '₱124.25')
    await page.getByRole('button', { name: /Transport/ }).click()
    await page.getByRole('button', { name: 'Delete expense' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await main(page, '₱154.50')
    await page.reload()
    await main(page, '₱154.50')

    await tab(page, 'Money')
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export' }).click()])
    assert.equal(file.suggestedFilename(), 'budget-backup-2026-01-05.json')
    const text = await readFile(await file.path(), 'utf8')
    const exported = JSON.parse(text)
    assert.equal(exported.expenses.length, 1)
    assert.equal(exported.expenses[0].amount, 4550)
    assert.equal(exported.incomes[0].amount, 140000)
    assert.equal(exported.plan.until, '2026-01-11')

    for (const bad of ['not json', JSON.stringify({ ...exported, expenses: [exported.expenses[0], { ...exported.expenses[0], id: 'x', amount: 1.5 }] })]) {
      await page.getByLabel('Backup file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(bad) })
      await page.getByText('Nothing was imported').waitFor()
      assert.equal(await page.getByRole('alertdialog').count(), 0)
    }
    await tab(page, 'Today')
    await main(page, '₱154.50')
    await add(page, '99', 'School')
    await main(page, '₱55.50')
    await tab(page, 'Money')
    const good = { name: 'good.json', mimeType: 'application/json', buffer: Buffer.from(text) }
    await page.getByLabel('Backup file').setInputFiles(good)
    await shot(page, '6-confirm-import')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
    await tab(page, 'Today')
    await main(page, '₱55.50')
    await tab(page, 'Money')
    await page.getByLabel('Backup file').setInputFiles(good)
    await page.getByRole('alertdialog').getByRole('button', { name: 'Replace' }).click()
    await tab(page, 'Today')
    await main(page, '₱154.50')
    await page.reload()
    await main(page, '₱154.50')
    await context.close()
    await server.stop()
  },

  // Money that comes in two gives, on days nobody knows in advance.
  async gives() {
    const server = await serve()
    const { page, context } = await open(server, 'gives', { date: '2026-01-05T09:00:00' })
    await addMoney(page, '500', null, '1st give')
    await tab(page, 'Money')
    const box = (name) => page.locator('section').filter({ has: page.getByRole('heading', { name }) })
    await page.getByLabel('Still waiting for: name').fill('2nd give')
    await tab(page, 'Today')
    await tab(page, 'Money')
    assert.equal(await page.getByLabel('Still waiting for: name').inputValue(), '2nd give', 'half-typed entries survive a tab switch')
    await page.getByLabel('Still waiting for: amount').fill('500')
    await page.getByRole('button', { name: 'Add to still waiting for' }).click()
    await box('Still waiting for').getByText('₱500.00').waitFor()
    await page.getByRole('group', { name: 'How long' }).getByRole('button', { name: '14 days' }).click()
    await page.getByText('Set to last until').waitFor()
    await tab(page, 'Today')
    await main(page, '₱35.71') // 500 over 14 days, without the 2nd give
    await page.getByText('Still waiting for ₱500.00. Not counted yet.').waitFor()

    await page.clock.setSystemTime(new Date('2026-01-08T09:00:00+08:00'))
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await page.getByRole('heading', { name: 'Thursday, January 8' }).waitFor()
    await tab(page, 'Money')
    await page.getByRole('button', { name: 'Arrived: 2nd give' }).click()
    assert.equal(await page.getByRole('dialog').getByLabel('Amount in pesos').inputValue(), '500')
    await finishMoney(page, '', null)
    await page.getByRole('button', { name: 'Arrived: 2nd give' }).waitFor({ state: 'detached' })
    await page.getByLabel('Bills to set aside: name').fill('Boarding')
    await page.getByLabel('Bills to set aside: amount').fill('340')
    await page.getByRole('button', { name: 'Add to bills to set aside' }).click()
    await box('Bills to set aside').getByText('₱340.00').waitFor()
    await page.getByLabel('Savings in pesos').fill('110')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await page.getByText('Savings updated').last().waitFor()
    await page.waitForFunction(() => !document.querySelector('.z-\\[60\\] > div'))
    await page.screenshot({ path: `${OUT}/17-money.png`, fullPage: true })
    await tab(page, 'Today')
    await main(page, '₱50.00') // (1000 - 340 - 110) over the 11 days to Jan 18

    await tab(page, 'Money')
    await page.getByRole('button', { name: 'Paid: Boarding' }).click()
    await page.getByRole('dialog').getByRole('radio', { name: 'Boarding' }).click()
    await page.getByRole('button', { name: 'Mark as paid' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.equal(await page.getByRole('button', { name: 'Paid: Boarding' }).count(), 0)
    await tab(page, 'Today')
    await page.getByText('₱550.00').waitFor() // money left is the same as before paying

    await tab(page, 'Money')
    await box('Money you got').getByRole('button', { name: /1st give/ }).click()
    await page.getByRole('dialog').getByLabel('Amount in pesos').fill('600')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await box('Money you got').getByText('+₱600.00').waitFor()
    await box('Money you got').getByRole('button', { name: /1st give/ }).click()
    await page.getByRole('button', { name: 'Delete money' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await box('Money you got').getByText('+₱600.00').waitFor({ state: 'detached' })
    await context.close()
    await server.stop()
  },

  async insights() {
    const server = await serve()
    const { page, context } = await open(server, 'insights', { date: '2026-01-10T09:00:00' })
    const jeep = (id, day) => expense(id, day, 1300, 'Transport', 'Jeep')
    await load(page, plan, [jeep('a', '2026-01-08'), jeep('b', '2026-01-09'), expense('c', '2026-01-09', 6500, 'Food', 'Lunch'), expense('d', '2026-01-10', 12000, 'School', 'Prints'), expense('e', '2026-01-05', 4000)])
    await page.getByRole('button', { name: /^Jeep/ }).click()
    await page.getByRole('listitem').filter({ hasText: 'Jeep' }).waitFor()
    await shot(page, '18-add-again')
    await tab(page, 'Insights')
    await page.getByText('₱264.00').waitFor()
    await page.getByText('₱44.00').waitFor() // over the 6 days since the first expense
    await page.getByText('3 days', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Friday, January 9: ₱78.00' }).click()
    await page.getByText('on Friday, January 9').waitFor()
    await page.waitForFunction(() => !document.querySelector('.z-\\[60\\] > div'))
    await page.screenshot({ path: `${OUT}/19-insights.png`, fullPage: true })
    await page.getByRole('button', { name: 'Last 30 days' }).click()
    await page.getByText('Dec 12, 2025').waitFor()
    await shot(page, '20-insights-30')
    await tab(page, 'History')
    await page.getByLabel('Search expenses').fill('jee')
    await page.getByText('3 found, ₱39.00 in total').waitFor()
    await page.getByLabel('Category').selectOption('Food')
    await page.getByText('No expenses match').waitFor()
    await page.getByLabel('Search expenses').fill('')
    await page.getByText('2 found').waitFor()
    await shot(page, '21-history-search')
    await context.close()
    await server.stop()
  },

  async history() {
    const server = await serve()
    const { page, context } = await open(server, 'history', { date: '2026-01-07T09:00:00' })
    await load(page, plan, [expense('a', '2026-01-06', 5000, 'Food', 'Lunch'), expense('b', '2026-01-06', 1000, 'Transport'), expense('c', '2026-01-05', 700, 'School', 'Pens')])
    await tab(page, 'History')
    const day = (name) => page.locator('section').filter({ has: page.getByRole('heading', { name }) })
    await day('Tuesday, January 6').getByText('₱60.00').waitFor()
    await page.getByRole('button', { name: /Lunch/ }).click()
    await page.getByRole('dialog').getByLabel('Amount in pesos').fill('75.25')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await day('Tuesday, January 6').getByText('₱85.25').waitFor()
    await page.getByRole('button', { name: /Pens/ }).click()
    await page.getByRole('button', { name: 'Delete expense' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await day('Monday, January 5').waitFor({ state: 'detached' })
    await context.close()
    await server.stop()
  },

  async update() {
    const server = await serve()
    const { page, context } = await open(server, 'update')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await add(page, '15', 'Food', { note: 'Siomai' })
    await page.reload()
    await page.waitForFunction(() => navigator.serviceWorker.controller)
    await page.getByText('Siomai').waitFor()
    assert.equal(await page.getByText('A new version is ready').count(), 0)
    server.site.newVersion = true
    await page.evaluate(async () => { window.beforeUpdate = true; await (await navigator.serviceWorker.ready).update() })
    await page.getByText('A new version is ready').waitFor()
    assert.ok(await page.evaluate(() => window.beforeUpdate), 'it waits for permission to reload')
    await page.getByRole('button', { name: 'Update' }).click()
    await page.waitForFunction(() => !window.beforeUpdate)
    await page.getByText('Siomai').waitFor()
    assert.equal(await page.getByText('A new version is ready').count(), 0)
    await context.close()
    await server.stop()
  },

  async smallCat() {
    const server = await serve()
    const { page, context } = await open(server, 'smallCat', { width: 320, height: 640 })
    const gaps = []
    for (let i = 0; i < 12; i++) {
      gaps.push(await page.evaluate(() => {
        const paws = ['.cat-arm', '.cat-tail'].map((s) => document.querySelector(s).getBoundingClientRect())
        const bubble = document.querySelector('[aria-label="Budget status"] [role=status]').parentElement.getBoundingClientRect()
        return Math.min(Math.min(...paws.map((p) => p.left)), bubble.left - Math.max(...paws.map((p) => p.right)))
      }))
      await page.waitForTimeout(280)
    }
    await page.screenshot({ path: `${OUT}/16-small-cat.png` })
    console.log(`      smallest gap around the cat: ${Math.min(...gaps).toFixed(1)}px`)
    assert.ok(Math.min(...gaps) >= 0, 'the cat stays on screen and clear of the speech bubble')
    await context.close()
    await server.stop()
  },

  async offline() {
    const server = await serve()
    const { page, context } = await open(server, 'offline')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.getByText('Ready to use offline').waitFor()
    const icons = await page.evaluate(async () => {
      const link = document.querySelector('link[rel=manifest]').href
      const manifest = await (await fetch(link)).json()
      const sizes = await Promise.all(manifest.icons.map(async (i) => { const img = new Image(); img.src = new URL(i.src, link); await img.decode(); return `${img.naturalWidth}${i.purpose ?? ''}` }))
      return { sizes, start: new URL(manifest.start_url, link).href, scope: (await navigator.serviceWorker.ready).scope }
    })
    assert.deepEqual(icons, { sizes: ['192', '512', '512maskable'], start: server.url, scope: server.url })
    const cdp = await context.newCDPSession(page)
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
    // Test windows are private, which is the one reason Edge gives for not offering to install.
    assert.deepEqual(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito'), [])

    await server.stop()
    await assert.rejects(fetch(server.url), 'the server is really off')
    await page.reload()
    await page.getByText('Add the money you have').waitFor()
    await add(page, '12.34', 'Load/Data')
    await page.reload()
    await page.getByRole('button', { name: /Load\/Data/ }).waitFor()
    const iconScale = () => page.getByRole('button', { name: /Load\/Data/ }).locator('svg').evaluate((e) => new DOMMatrix(getComputedStyle(e.parentElement).transform).a)
    await page.waitForTimeout(1500)
    assert.equal(await iconScale(), 1, 'icons settle at full size after popping')
    assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('700 20px "Gabarito Variable"', '₱1'))), 'fonts work offline')
    await tab(page, 'History')
    await page.getByText('₱12.34').first().waitFor()
    await context.close()
  },

  async dates() {
    const server = await serve()
    const { page, context } = await open(server, 'dates', { date: '2026-01-04T23:58:00' })
    await load(page, plan, [expense('a', '2026-01-04', 5000, 'Personal', 'New bag')])
    await page.getByText('Add the money you have').waitFor()
    await page.getByText("You haven't added any money yet").waitFor()
    await shot(page, '7-before')
    await page.getByRole('button', { name: 'Add expense' }).click()
    assert.equal(await page.getByRole('dialog').getByLabel('Date').inputValue(), '2026-01-04')
    await page.clock.runFor(150_000)
    await page.clock.resume()
    await page.locator('h1', { hasText: 'Monday, January 5' }).waitFor()
    assert.equal(await page.getByRole('dialog').getByLabel('Date').inputValue(), '2026-01-05', 'an open form follows midnight')
    await page.getByRole('dialog').getByLabel('Date').fill('2026-01-02')
    await page.getByText('This date is before the first money you added').waitFor()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await main(page, '₱100.00')

    await add(page, '85', 'Food')
    await page.getByText('Only ₱15.00 left for today').waitFor()
    await shot(page, '8-low')
    await add(page, '40', 'Personal', { note: 'Milk tea' })
    await page.getByText("You're ₱25.00 over today's limit").waitFor()
    await main(page, '₱25.00')
    await shot(page, '9-over-today')
    await add(page, '900', 'School', { date: '2026-01-10' })
    await page.getByText("You've logged ₱25.00 more than the money you got").waitFor()
    await tab(page, 'History')
    await page.getByText('Not counted. This is before the first money you added.').waitFor()
    await shot(page, '10-history')
    await load(page, { ...plan, savings: 100100 }, [])
    await page.getByText('₱1.00 into the money you set aside').waitFor()
    // Reopening after days in the background must refresh without waiting for a timer.
    await page.clock.setSystemTime(new Date('2026-01-15T08:00:00+08:00'))
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await page.getByRole('heading', { name: 'Thursday, January 15' }).waitFor()
    await load(page, plan, [expense('a', '2026-01-08', 40000)])
    await page.getByText('You have ₱600.00. Tell me how long it should last.').waitFor()
    await shot(page, '22-needs-date')
    await page.getByRole('main').locator('div:not([hidden]) >> role=button[name="30 days"]').first().click()
    await main(page, '₱20.00')
    await context.close()
    await server.stop()
  },

  // On the real clock, because a fake one freezes animations after a time jump.
  async animation() {
    const server = await serve()
    const { page, context } = await open(server, 'animation')
    const now = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10)
    await load(page, { ...plan, until: now }, [], [money('i', now, 10000)])
    const frames = []
    for (let i = 0; i < 4; i++) {
      frames.push(await page.locator('.cat-float').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f))
      await page.screenshot({ path: `${OUT}/15-float-${i}.png`, clip: { x: 0, y: 0, width: 390, height: 300 } })
      await page.waitForTimeout(700)
    }
    assert.ok(Math.max(...frames) - Math.min(...frames) > 3, `the happy cat floats, got ${frames}`)
    await add(page, '125', 'Personal')
    await page.getByText('more than the money you got').waitFor()
    await page.waitForTimeout(1500)
    const stuck = await page.evaluate(() => [...document.querySelectorAll('main :not(input), nav *')].filter((e) => {
      const { transform, opacity } = e.style
      return (transform && transform !== 'none') || (opacity && opacity !== '1')
    }).map((e) => `${e.tagName} ${e.style.cssText}`))
    assert.deepEqual(stuck, [], 'every animation finishes')
    await page.screenshot({ path: `${OUT}/14-over-real-clock.png` })
    await context.close()
    await server.stop()
  },

  async layout() {
    const server = await serve()
    const { page, context } = await open(server, 'layout', { date: '2026-01-07T10:00:00', width: 320, height: 640, colorScheme: 'dark', reducedMotion: 'reduce' })
    const big = { ...plan, until: '2026-01-07', setAside: [{ id: 'f', name: 'Boarding house rent and utilities', amount: 10_000 }] }
    await load(page, big, [expense('a', '2026-01-07', 123456789, 'Load/Data', 'A very long note about load that should not break the layout at all'), expense('b', '2026-01-07', 4500, 'Food', 'Lunch')], [money('i', '2026-01-07', 1_000_000_000)])
    const fits = async (where) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} scrolls sideways at 320px`)
    await fits('Today')
    const numberFits = () => page.getByTestId('main-number').evaluate((e) => e.scrollWidth <= e.clientWidth)
    assert.ok(await numberFits(), 'a huge amount fits its card')
    await shot(page, '11-dark-today')
    await tab(page, 'History')
    await fits('History')
    await tab(page, 'Insights')
    await fits('Insights')
    await shot(page, '23-dark-insights')
    await tab(page, 'Money')
    await fits('Money')
    await page.screenshot({ path: `${OUT}/12-dark-money.png`, fullPage: true })
    for (const [allowance, text] of [[2_345_678, '₱23,456.78'], [99_999, '₱999.99']]) {
      await load(page, { ...plan, until: '2026-01-07' }, [], [money('i', '2026-01-07', allowance)])
      await main(page, text)
      assert.ok(await numberFits(), `${allowance} centavos fits beside the ring`)
    }
    await page.getByRole('button', { name: 'Add expense' }).click()
    await fits('Add expense')
    await page.getByRole('dialog').getByRole('button', { name: 'Add expense' }).scrollIntoViewIfNeeded()
    await shot(page, '13-dark-add')
    await context.close()
    await server.stop()
  },
}

const results = await Promise.allSettled(Object.entries(scenarios).map(async ([name, run]) => {
  const start = Date.now()
  await run()
  console.log(`ok    ${name} (${((Date.now() - start) / 1000).toFixed(1)}s)`)
}))
results.forEach((r, i) => r.status === 'rejected' && console.log(`FAIL  ${Object.keys(scenarios)[i]}\n${String(r.reason?.stack).slice(0, 900)}`))
if (problems.length) console.log('Problems:\n' + [...new Set(problems)].join('\n'))
await browser.close()
process.exit(results.some((r) => r.status === 'rejected') || problems.length ? 1 : 0)
