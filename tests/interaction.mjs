import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { build } from '../scripts/build.mjs'

const standalone = process.argv[2]
if (!standalone) build()
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 720 },
  })
  const errors = []
  context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  context.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)))
  const p = await context.newPage()
  p.setDefaultTimeout(3500)
  const el = (css) => p.locator(css)
  const count = (css) => el(css).count()
  const key = (name) => p.keyboard.press(name)
  const go = (hash) => p.goto(pathToFileURL(standalone || 'dist/features.html').href + hash)
  await go('#pipeline')
  await p.waitForFunction(() => window.ready)
  assert.equal(await count('.present .vector-step'), 3)
  await key('ArrowRight')
  assert.equal(await count('.present .dim'), 2)
  await el('.present [data-step="2"]').click()
  assert.equal(await count('.present .vector-step.visible'), 3)
  await el('.present [data-step="-1"]').click()
  assert.equal(await count('.present .dim'), 0)
  await el('.present [data-focus="1"]').click()
  assert.equal(await count('.present .vector-step.visible'), 2)
  const art = el('.present .art > svg')
  const original = await art.getAttribute('viewBox')
  await el('.present [data-zoom]').click()
  assert.notEqual(await art.getAttribute('viewBox'), original)
  assert.ok((await art.boundingBox()).height > 500)
  await key('Escape')
  assert.equal(await art.getAttribute('viewBox'), original)
  await key('ArrowLeft')
  assert.equal(await count('.present .vector-step.visible'), 1)
  await go('#curve')
  await el('.present [data-toggle="1"]').click()
  await el('.present [data-toggle="0"]').click()
  assert.equal(await count('.present .off'), 1)
  await el('.present [data-toggle="1"]').click()
  assert.equal(await count('.present .off'), 0)
  await key('p')
  await p.mouse.move(222, 288)
  assert.ok(await el('.laser-dot').isVisible())
  await key('d')
  assert.ok(!(await el('.laser-dot').isVisible()))
  const paths = '.present .ink-layer path'
  await p.mouse.move(240, 250)
  await p.mouse.down()
  await p.mouse.move(800, 250, { steps: 20 })
  await p.mouse.up()
  assert.equal(await count(paths), 1)
  assert.match(await el(paths).getAttribute('d'), /^M300\.0 312\.5 /)
  await key('ArrowRight')
  assert.equal(await count(paths), 0)
  await key('ArrowLeft')
  assert.equal(await count(paths), 1)
  await key('e')
  await p.mouse.click(340, 250)
  assert.equal(await count(paths), 0)
  await key('z')
  assert.equal(await count(paths), 1)
  await key('y')
  assert.equal(await count(paths), 0)
  await key('z')
  await key('c')
  assert.equal(await count(paths), 0)
  await key('z')
  assert.equal(await count(paths), 1)
  await key('Escape')
  assert.equal(await el('body').getAttribute('data-mode'), null)
  assert.equal(await count('dialog[open]'), 0)
  const [speaker] = await Promise.all([p.waitForEvent('popup'), key('s')])
  await speaker.locator('#now .ink-layer path').waitFor({ state: 'attached', timeout: 2000 })
  const palettes = new Set()
  for (const theme of ['dark', 'paper', 'ocean', 'cobalt', 'slate', 'sage', 'oxford', 'light']) {
    await key('t')
    await el('[data-choice="' + theme + '"]').click()
    palettes.add(await el('.slides .present').evaluate((s) => getComputedStyle(s).backgroundColor))
    assert.equal(await speaker.locator('body').getAttribute('data-theme'), theme)
    assert.equal(await el('#refs').getAttribute('data-theme'), 'paper')
  }
  assert.equal(palettes.size, 8)
  await speaker.close()
  if (!standalone) {
    await p.goto(pathToFileURL('dist/icons.html').href)
    await el('input').fill('显微镜')
    assert.equal(await count('.icon-results button'), 1)
    await el('.icon-results button').click()
    await p.waitForFunction(() =>
      document.querySelector('[role=status]').textContent.includes(':icon[microscope]'),
    )
    await p.goto(pathToFileURL('dist/layouts.html').href)
    assert.equal(await count('.samples article'), 30)
    await el('[data-preview-theme="oxford"]').click()
    assert.equal(await el('#stage').getAttribute('data-theme'), 'oxford')
    await el('[data-filter="cards"]').click()
    assert.equal(await count('.samples article:not([hidden])'), 8)
    await el('[data-filter="all"]').click()
    assert.equal(await count('.samples article:not([hidden])'), 30)
    await el('.samples article').last().locator('.caption button').click()
    assert.match(await el('.samples article').last().locator('pre').textContent(), /ablation/)
  }
  assert.deepEqual(errors, [])
  console.log('离线交互检查通过 · ' + (standalone || '演示稿、图标库和版式库'))
} finally {
  await browser.close()
}
