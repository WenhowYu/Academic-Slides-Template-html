import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { measurePage } from '../scripts/quality.mjs'
const external = process.argv[2]
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    viewport: { width: 1400, height: 900 },
  })
  ctx.setDefaultTimeout(4000)
  const errors = []
  ctx.on('page', (page) => page.on('pageerror', (err) => errors.push(err.message)))
  const p = await ctx.newPage()
  const key = (k) => p.keyboard.press(k)
  const active = () => p.locator('section.sheet.present').getAttribute('id')
  await p.goto(pathToFileURL(external || 'dist/lab.html').href + '#path')
  await p.waitForFunction(() => window.ready)
  const snapshot = () => p.locator('.present canvas').evaluate((c) => c.toDataURL().slice(-2000))
  const initial = await snapshot()
  await p.locator('[data-plus]').click()
  assert.notEqual(await snapshot(), initial)
  await p.locator('[data-home]').click()
  assert.equal(await snapshot(), initial)
  const area = await p.locator('.present canvas').boundingBox()
  await p.mouse.move(area.x + 220, area.y + 120)
  await p.mouse.down()
  await p.mouse.move(area.x + 450, area.y + 95, { steps: 4 })
  await p.mouse.up()
  assert.notEqual(await snapshot(), initial)
  await p.locator('[data-play]').click()
  await p.waitForFunction(() => Number(document.querySelector('.present input[type=range]').value) > 0)
  await p.locator('[data-play]').click()
  await p.locator('.space3d input').fill('500')
  assert.match(await p.locator('.space3d output').textContent(), /6\.00/)
  await p.locator('.space3d input').blur()
  await key('ArrowRight')
  await key('ArrowRight')
  assert.equal(await active(), 'proof')
  assert.equal(await p.locator('.proof-step.visible').count(), 1)
  await key('q')
  await p.locator('.search-panel input').fill('消融')
  await key('Enter')
  assert.equal(await active(), 'backup')
  await key('u')
  assert.equal(await active(), 'proof')
  assert.equal(await p.locator('.proof-step.visible').count(), 1)
  await key('q')
  await p.locator('.search-panel nav button').last().click()
  assert.ok((await p.locator('.matches button').count()) >= 2)
  await key('Escape')
  if (!external) {
    const [s] = await Promise.all([p.waitForEvent('popup'), key('s')])
    await s.locator('#adjustTime').waitFor()
    await s.keyboard.press('q')
    await s.locator('.search-panel input').fill('点云')
    await s.keyboard.press('Enter')
    assert.equal(await active(), 'path')
    await s.keyboard.press('u')
    assert.equal(await active(), 'proof')
    s.once('dialog', (dialog) => dialog.accept('0:30'))
    await s.locator('#adjustTime').click()
    await s.locator('#skipOptional').waitFor()
    assert.match(await s.locator('#paceHint').innerText(), /可略过/)
    await s.locator('#skipOptional').click()
    assert.equal(await active(), 'performance')
    await s.close()
    await p.evaluate(() => {
      const copy = document.querySelector('.present .body')
      copy.innerHTML =
        '<p style="font-size:17px;color:#ddd;background:white">' +
        '文字'.repeat(100) +
        '</p><img width="500" height="240" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">'
      return copy.querySelector('img').decode()
    })
    const audit = await p.evaluate(measurePage)
    assert.ok(audit.warnings.length >= 4, JSON.stringify(audit))
  }
  assert.deepEqual(errors, [])
  console.log(
    '交互检查通过 · 三维轨迹、公式、答疑、原位返回' + (external ? ' · 单文件' : '、现场控时、质量提醒'),
  )
} finally {
  await browser.close()
}
