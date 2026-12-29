import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { fixture } from './editor-fixture.mjs'

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
const f = fixture(true)
f.pictures()
const child = spawn(process.execPath, ['scripts/dev.mjs'], {
  cwd: f.dir,
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  const url = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('preview timeout')), 10000)
    child.stdout.on('data', (b) => {
      const base = b.toString().match(/http:\/\/127\.0\.0\.1:\d+/)
      if (base) {
        clearTimeout(timeout)
        resolve(base[0])
      }
    })
    child.on('exit', () => {
      clearTimeout(timeout)
      reject(Error('preview stopped'))
    })
  })
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } })
  ctx.setDefaultTimeout(5000)
  const errors = []
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const preview = await ctx.newPage()
  await preview.goto(url + '/#data')
  await preview.waitForFunction(() => window.ready)
  assert.equal(await preview.locator('.tools button[title="图文微调 (M)"]').count(), 1)
  const [p] = await Promise.all([ctx.waitForEvent('page'), preview.keyboard.press('m')])
  await p.waitForURL('**/edit?deck=index.html#data')
  const title = p.locator('#canvas h1 [contenteditable]:visible')
  await title.waitFor()
  assert.equal(await title.innerText(), '结果')
  assert.equal(await p.locator('#canvas .chart[contenteditable]').count(), 0)
  assert.equal(await p.locator('#canvas .chart output').textContent(), '50%')
  const token = await p.locator('[name=edit-token]').getAttribute('content')
  assert.equal((await ctx.request.get(url + '/_edit/model')).status(), 403)
  assert.equal(
    (
      await ctx.request.post(url + '/_edit/save', {
        headers: { 'x-slides-edit': token, origin: 'https://example.org' },
        data: {},
      })
    ).status(),
    403,
  )
  const stale = await ctx.newPage()
  await stale.goto(url + '/edit')
  await stale.locator('#canvas h1 [contenteditable]:visible').fill('另一个改动')
  await title.click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText('数据与分析')
  await p.keyboard.press('Enter')
  await p.click('#undo')
  assert.equal(await title.innerText(), '结果')
  await p.click('#redo')
  assert.equal(await title.innerText(), '数据与分析')
  await title.fill('临时标题')
  await p.keyboard.press('Escape')
  assert.equal(await title.innerText(), '数据与分析')
  await p.locator('#canvas td [contenteditable]').nth(1).fill('3.14')
  await p.locator('#canvas .takeaway a [contenteditable]').click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText('回到首页')
  await p.click('#prev')
  const author = p.locator('#canvas strong [contenteditable]:visible')
  await author.fill('T. Wu')
  assert.match(await p.innerText('#hint'), /联动第 1、3 页/)
  await p.locator('#notes [contenteditable]:visible').fill('先自我介绍')
  await p.click('#review')
  assert.equal(await p.locator('#differences ins').count(), 5)
  const waitForSave = (page) => page.waitForResponse((r) => r.url().endsWith('/_edit/save'))
  const [response] = await Promise.all([waitForSave(p), p.click('#confirm')])
  assert.equal(response.status(), 200, (await response.json()).error)
  await p.locator('#changes').waitFor({ state: 'hidden' })
  assert.match(f.read('sections/body.md'), /\| 样本 \| 3\.14 \| … \|/)
  assert.match(f.read('sections/body.md'), /回到首页 \|\| Back/)
  assert.match(f.read('slides.md'), /先自我介绍 \|\| Notes only/)
  assert.match(f.read('dist/version-5.html'), /数据与分析/)
  assert.doesNotMatch(f.read('dist/en-version-5.html'), /数据与分析/)
  assert.doesNotMatch(f.read('dist/index.html'), /data-edit-id|edit-token|\/_edit\//)
  await preview.waitForFunction(() => document.querySelector('.present h1')?.textContent === '数据与分析')
  await p.selectOption('#language', 'en')
  await p.waitForURL('**/edit?deck=en-index.html#cover')
  await p.selectOption('#length', 'en-version-5.html')
  await p.waitForURL('**/edit?deck=en-version-5.html#cover')
  assert.equal(await title.innerText(), 'A title')
  await title.fill('Revised talk')
  const [enSave] = await Promise.all([waitForSave(p), p.keyboard.press('ControlOrMeta+s')])
  assert.equal(enSave.status(), 200, (await enSave.json()).error)
  assert.match(f.read('slides.md'), /title: "Revised talk"/)
  assert.match(f.read('slides.md'), /title: 报告题目 # keep/)
  const [conflict] = await Promise.all([waitForSave(stale), stale.click('#save')])
  assert.equal(conflict.status(), 409)
  await stale.locator('#changes[open]').waitFor()
  assert.match(await stale.innerText('#differences'), /另一个改动/)
  assert.doesNotMatch(f.read('slides.md'), /另一个改动/)

  await p.goto(url + '/edit#split')
  const image = p.locator('#canvas .sheet:visible img').first()
  await image.waitFor()
  await p.evaluate(() => document.fonts.ready)
  const drag = async (loc, dx, dy) => {
    const r = await loc.boundingBox()
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + dx, y + dy, { steps: 6 })
    await p.mouse.up()
  }
  const before = await image.boundingBox()
  await drag(image, 20, -15)
  const moved = await image.boundingBox()
  assert.ok(Math.abs(moved.x - before.x - 20) < 1 && Math.abs(moved.y - before.y + 15) < 1)
  await drag(p.locator('[data-corner=se]'), -70, -50)
  const small = await image.boundingBox()
  assert.ok(small.width < moved.width - 35)
  assert.ok(Math.abs(small.width / small.height - before.width / before.height) < 0.001)
  assert.ok(Math.abs(small.x - moved.x) < 1 && Math.abs(small.y - moved.y) < 1)
  await p.click('#undo')
  assert.equal((await image.boundingBox()).width, before.width)
  await p.click('#redo')
  assert.equal((await image.boundingBox()).width, small.width)
  const x = Number(await p.inputValue('#imageX'))
  await p.keyboard.press('Shift+ArrowRight')
  assert.equal(Number(await p.inputValue('#imageX')), x + 10)
  await p.fill('#imageScale', '86')
  await p.keyboard.press('Enter')
  await title.click()
  await p.fill('#fontSize', '52')
  await p.keyboard.press('Enter')
  assert.ok(await p.isDisabled('#bold'))
  assert.ok(await p.isDisabled('#fontColor'))
  const selectText = async (el, a, b) => {
    await el.focus()
    await el.evaluate(
      (el, [a, b]) => {
        const point = (n) => {
          const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
          for (let node = w.nextNode(); node; node = w.nextNode()) {
            if (n <= node.length) return [node, n]
            n -= node.length
          }
          throw Error('invalid selection')
        }
        getSelection().setBaseAndExtent(...point(a), ...point(b))
      },
      [a, b],
    )
    await p.waitForFunction(
      (n) => document.querySelector('#textKind').textContent === '选中 ' + n + ' 字',
      Math.abs(b - a),
    )
  }
  // The title reads Diagram. Format only "iagr" and underline just "ag".
  await selectText(title, 5, 1)
  await p.click('[data-color="#087660"]')
  await p.click('#bold')
  await p.keyboard.press('ControlOrMeta+i')
  await selectText(title, 2, 4)
  await p.keyboard.press('ControlOrMeta+u')
  await p.fill('#fontSize', '61')
  await p.keyboard.press('Enter')
  const middle = title.locator('span').filter({ hasText: 'ag' })
  assert.equal(await middle.textContent(), 'ag')
  assert.match(await middle.getAttribute('style'), /underline/)
  await p.click('#undo')
  assert.doesNotMatch(await middle.getAttribute('style'), /61px/)
  await p.click('#redo')
  assert.match(await middle.getAttribute('style'), /61px/)
  await p.click('#review')
  assert.equal(await p.locator('#differences ins').count(), 2)
  assert.match(await p.innerText('#differences'), /「ag」.*加粗、斜体、下划线/)
  const [layoutSave] = await Promise.all([waitForSave(p), p.click('#confirm')])
  assert.equal(layoutSave.status(), 200, (await layoutSave.json()).error)
  await p.locator('#changes').waitFor({ state: 'hidden' })
  await p.reload()
  await title.waitFor()
  assert.equal(await title.textContent(), 'Diagram')
  assert.equal(await title.evaluate((el) => getComputedStyle(el).fontSize), '52px')
  assert.deepEqual(
    await middle.evaluate((el) => {
      const s = getComputedStyle(el)
      return [s.fontSize, s.color, s.fontWeight, s.fontStyle, s.textDecorationLine]
    }),
    ['61px', 'rgb(8, 118, 96)', '850', 'italic', 'underline'],
  )
  assert.equal(await title.evaluate((el) => el.firstChild.textContent), 'D')
  assert.equal(await title.evaluate((el) => el.lastChild.textContent), 'am')
  assert.equal(await image.evaluate((el) => el.style.scale), '0.86')
  assert.match(
    f.read('dist/version-5.html'),
    /color:#087660;.*?font-style:italic;.*?text-decoration:underline;[^>]*>ag<\/span>/,
  )
  assert.doesNotMatch(f.read('dist/en-index.html'), /color:#087660;/)
  // Typing before a marked word repositions styles; undo and redo also
  // restore the text and its ranges as a single edit.
  await selectText(title, 0, 1)
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.insertText('前言')
  await p.keyboard.press('Enter')
  assert.equal(await title.textContent(), '前言Diagram')
  assert.equal(await middle.textContent(), 'ag')
  await p.click('#undo')
  assert.equal(await title.textContent(), 'Diagram')
  assert.equal(await middle.textContent(), 'ag')
  await p.click('#redo')
  assert.equal(await title.textContent(), '前言Diagram')
  assert.equal(await middle.textContent(), 'ag')
  await p.click('#undo')
  await selectText(title, 2, 4)
  await p.fill('#hexColor', '#bb432c')
  await p.keyboard.press('Enter')
  assert.match(await middle.getAttribute('style'), /187, 67, 44/)
  await p.click('#resetFormat')
  assert.equal(await middle.count(), 0)
  assert.equal(await title.locator('span').count(), 2)
  await selectText(title, 1, 5)
  await p.click('#resetFormat')
  assert.equal(await title.locator('span').count(), 0)
  await title.click()
  await p.click('#resetFormat')
  await image.click()
  await p.click('#resetFormat')
  const [reset] = await Promise.all([waitForSave(p), p.keyboard.press('ControlOrMeta+s')])
  assert.equal(reset.status(), 200, (await reset.json()).error)
  assert.doesNotMatch(f.read('sections/body.md'), /@format /)
  await p.click('#next')
  await p.selectOption('#imagePicker', 'copy2.img1')
  await p.fill('#imageX', '-48')
  await p.keyboard.press('Enter')
  assert.equal(await image.evaluate((el) => el.style.translate), '')
  assert.match(
    await p
      .locator('#canvas .sheet:visible img')
      .last()
      .evaluate((el) => el.style.translate),
    /-48px/,
  )
  await p.click('#review')
  p.once('dialog', (dialog) => dialog.accept())
  await p.click('#discard')
  assert.equal(await p.locator('#save').isDisabled(), true)
  assert.equal(
    await p
      .locator('#canvas .sheet:visible img')
      .last()
      .evaluate((el) => el.style.translate),
    '',
  )
  assert.deepEqual(errors, [])
  console.log(
    '图文微调通过 · 选区颜色、加粗、斜体、下划线、拖动、缩放、字号、恢复、当前页、联动、双语与版本、撤销、快捷键、保存、冲突保护',
  )
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit')
    child.kill()
    await exit
  }
  await browser.close()
  f.cleanup()
}
