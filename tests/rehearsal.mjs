import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { readVersions } from '../scripts/source.mjs'
import { renderDeck } from '../scripts/render.mjs'
import { planner } from '../scripts/planner.mjs'
import { build } from '../scripts/build.mjs'
import { parse } from 'csv-parse/sync'

build()
const fixture = readVersions(`---
title: Rehearsal test
durations: [2, 5]
---
@id start
@time 10
# Start
>>>
PRIVATE NOTE
---
@id method
@chapter Method
@steps
# =A1
- One
- Two
---
@chapter Method
@id end
# End
---
@appendix
# Appendix`).map((deck) => ({ deck, html: renderDeck(deck, { planner: true }) }))
const temp = mkdtempSync(join(tmpdir(), 'research-slides-test-'))
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  for (const file of [
    'lib',
    'player.js',
    'advanced.js',
    'theme.css',
    'features.js',
    'rehearsal.js',
    'rehearsal.css',
    'planner.css',
  ]) {
    cpSync('dist/' + file, join(temp, file), { recursive: true })
  }
  for (const { deck, html } of fixture) writeFileSync(join(temp, deck.preview), html)
  writeFileSync(join(temp, 'versions.html'), planner(fixture))
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 820 },
  })
  context.setDefaultTimeout(3000)
  const errors = []
  context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  context.on('requestfailed', (r) => errors.push([r.url(), r.failure()]))
  const p = await context.newPage()
  const key = (name) => p.keyboard.press(name)
  const slide = (index) => p.evaluate((i) => Reveal.slide(i, 0, -1), index)
  const sec = (n) =>
    p.evaluate((n) => {
      window.virtualTime += n * 1000
    }, n)
  await p.addInitScript(() => {
    window.virtualTime = 0
    performance.now = () => window.virtualTime
  })
  const ready = () => p.waitForFunction(() => window.ready)
  const popup = async (name) => {
    const [s] = await Promise.all([p.waitForEvent('popup'), key(name)])
    await s.locator('#meter').waitFor()
    await s.waitForFunction(() =>
      Array.from(document.querySelectorAll('link[rel=stylesheet]')).every((link) => link.sheet),
    )
    await s.evaluate(() => document.fonts.ready)
    await s.waitForLoadState('networkidle')
    return s
  }
  await p.goto(pathToFileURL(join(temp, 'versions.html')).href)
  await p.evaluate(() => document.fonts.ready)
  await p.locator('a.launch').first().click()
  await ready()
  assert.equal(await p.evaluate(() => Reveal.getIndices().h), 0)
  let s = await popup('r')
  const text = (selector) => s.locator(selector).innerText()
  const click = (selector) => s.locator(selector).click()
  await sec(15)
  await key('ArrowRight')
  await sec(7)
  await key('ArrowRight') // a fragment, still the same visit
  await sec(4)
  await s.keyboard.press('r')
  await sec(300)
  await key('r')
  await sec(9)
  await slide(0)
  await sec(5)
  await slide(2)
  await sec(82)
  await slide(3)
  await sec(35)
  await key('Shift+r')
  assert.equal(await p.locator('#report').count(), 0)
  assert.match(await text('#summary'), /02:02[\s\S]*02:00[\s\S]*00:35/)
  assert.match(await text('#advice'), /End/)
  assert.deepEqual(await s.locator('#breakdown td:nth-child(4)').allTextContents(), [
    '00:20',
    '00:20',
    '01:22',
    '00:35',
  ])
  assert.deepEqual(await s.locator('#breakdown td:last-child').allTextContents(), ['2', '1', '1', '1'])
  await click('#byChapter')
  assert.match(await text('#breakdown'), /01:42/)
  const [download] = await Promise.all([s.waitForEvent('download'), click('#download')])
  const csv = readFileSync(await download.path(), 'utf8')
  assert.doesNotMatch(csv, /PRIVATE NOTE/)
  const data = parse(csv, { columns: true, bom: true })
  assert.equal(data[0].actual_s, '20')
  assert.equal(data[1].title, "'=A1")
  assert.equal(data[3].appendix, 'true')
  assert.equal(data[3].plan_s, '')
  await click('#byPage')
  await click('[data-retry="1"]')
  assert.equal(await p.evaluate(() => Reveal.getIndices().h), 1)
  await sec(15)
  await click('#finish')
  assert.match(await text('#summary'), /1 \/ 3/)
  assert.equal(await s.locator('#runs option').count(), 2)
  await click('#closeReport')
  await slide(0)
  await key('r')
  for (let i = 0; i < 3; i++) {
    await slide(i)
    await sec(40)
  }
  await key('Shift+r')
  assert.match(await text('#summary'), /−00:02/)
  await click('#byRun')
  assert.equal(await s.locator('[data-attempt]').count(), 3)
  await click('[data-attempt="1"]')
  assert.match(await text('#summary'), /1 \/ 3/)
  await p.reload()
  await ready()
  s = await popup('s')
  await click('#past')
  assert.equal(await s.locator('#runs option').count(), 3)
  s.once('dialog', (dialog) => dialog.accept())
  await click('#deleteRun')
  await s.waitForFunction(() => document.querySelectorAll('#runs option').length === 2)
  await click('#closeReport')
  await key('r')
  await sec(22)
  await s.close()
  await sec(100)
  s = await popup('s')
  assert.equal(await text('#rec'), '已暂停')
  await key('Shift+r')
  assert.match(await text('#summary'), /00:22/)
  await p.goto(pathToFileURL(join(temp, 'index.html')).href)
  await ready()
  s = await popup('s')
  assert.match(await text('#past'), /0$/)
  await key('r')
  await sec(17)
  await p.reload()
  await ready()
  s = await popup('s')
  await click('#past')
  assert.match(await text('#runs'), /中断/)
  assert.match(await text('#summary'), /00:17/)
  assert.deepEqual(errors, [])
  console.log('排练检查通过 · 暂停、分步、回翻、附录、重练、历史、CSV、窗口关闭与中断恢复')
} finally {
  await browser.close()
  rmSync(temp, { recursive: true, force: true })
}
