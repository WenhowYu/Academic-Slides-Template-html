import { mark, sameRuns, spliceRuns, difference } from '../theme/runs.js'
import { loadVersions } from '../scripts/files.mjs'
import { renderDeck } from '../scripts/render.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './editor-fixture.mjs'
import { editModel, saveEdits } from '../scripts/edit.mjs'

const main = 'slides.md',
  section = 'sections/body.md'
function project(t) {
  const root = process.cwd()
  const f = fixture()
  process.chdir(f.dir)
  t.after(() => {
    process.chdir(root)
    f.cleanup()
  })
  return f
}
function unit(m, text) {
  const ids = Object.entries(m.fields)
    .filter(([, field]) => field.value === text)
    .map(([id]) => id)
  assert.ok(ids.length, text + ' should be editable')
  return ids[0]
}
test('save edits to exact source spans, including localized YAML, repeated cells, links and included chapters', (t) => {
  const { read } = project(t)
  const before = read(main),
    body = read(section)
  const m = editModel()
  const changes = {
    [unit(m, '报告题目')]: '测试: α & β',
    [unit(m, '仅讲者可见')]: '内部备注',
    [unit(m, '结果')]: '新结果',
    [unit(m, '研究')]: '实验',
    [unit(m, '…')]: '1.4',
    [unit(m, '返回')]: '回到前页',
    [unit(m, 'A. Li')]: 'Y. Wang',
  }
  const r = saveEdits({ ...m, changes }, () => {})
  assert.equal(r.count, 7)
  assert.equal(
    read(main),
    before
      .replace('报告题目', '"测试: α & β"')
      .replace('仅讲者可见', '内部备注')
      .replace("'A. Li'", '"Y. Wang"'),
  )
  assert.equal(
    read(section),
    body.replace('结果', '新结果').replaceAll('研究', '实验').replace('…', '1.4').replace('返回', '回到前页'),
  )
  assert.equal(read(r.backup + '/' + main), before)
  assert.equal(read(r.backup + '/' + section), body)
  const english = editModel('en-version-5.html')
  assert.equal(english.title, 'A title')
  assert.ok(unit(english, 'Results'))
  assert.ok(unit(english, 'Y. Wang'))
  assert.doesNotMatch(english.pages[1].html, /<(?:code|math)[^>]*>[^<]*<span data-edit-id/)
  assert.throws(() => saveEdits({ ...m, changes }, () => {}), { status: 409 })
})
test('invalid submissions and failed multi-file rebuilds do not overwrite the source', (t) => {
  const { read } = project(t)
  const m = editModel()
  const before = [read(main), read(section)]
  for (const changes of [
    { unknown: 'bad' },
    ...['', 'a\nb', '<i>bad</i>', '**bold**', '[@x]', '[[a || b]]', 'x | y'].map((text) => ({
      [unit(m, '…')]: text,
    })),
  ]) {
    assert.throws(() => saveEdits({ ...m, changes }, () => {}))
  }
  const changes = { [unit(m, '报告题目')]: '新标题', [unit(m, '返回')]: '回到标题' }
  let calls = 0
  assert.throws(
    () =>
      saveEdits({ ...m, changes }, () => {
        if (++calls === 1) throw Error('rebuild failed')
      }),
    /rebuild failed/,
  )
  assert.equal(calls, 2)
  assert.deepEqual([read(main), read(section)], before)
})
test('ordinary single-language decks support direct edits around code, math and formatting', (t) => {
  const { read, write } = project(t)
  const raw = '---\ntitle: Demo\n---\n# Example\n\n- **One** and `code` or $x$.\n'
  write(main, raw)
  const m = editModel()
  assert.equal(m.versions.length, 1)
  assert.ok(!Object.values(m.fields).some((f) => ['code', 'x'].includes(f.value)))
  saveEdits({ ...m, changes: { [unit(m, 'One')]: 'Two' } }, () => {})
  assert.equal(read(main), raw.replace('One', 'Two'))
})

test('layout, localized text and reset share one transaction, preserving CRLF and included files', (t) => {
  const { read } = project(t)
  const start = read(main),
    part = read(section),
    m = editModel()
  const r = saveEdits(
    {
      ...m,
      changes: { [unit(m, '结果')]: '最新结果' },
      formats: { 0: { title: { color: '#976BE6', size: 84 } }, 1: { title: { size: 64 } } },
    },
    () => {},
  )
  assert.equal(r.count, 3)
  assert.equal(read(r.backup + '/' + main), start)
  assert.equal(read(r.backup + '/' + section), part)
  assert.match(read(main), /\r\n@format .*\r\n@layout cover/)
  assert.match(read(section), /^@format .*\n@chapter /)
  for (const deck of loadVersions()) {
    const html = renderDeck(deck, { notes: false })
    assert.doesNotMatch(html, /data-format|data-edit-id|@format/)
    if (deck.meta.lang === 'en') assert.doesNotMatch(html, /#976BE6|最新结果/)
    else {
      assert.match(html, /font-size:84px;color:#976BE6/)
      assert.match(html, /font-size:64px;[^>]*>最新结果/)
    }
  }
  const en = editModel('en-index.html')
  saveEdits({ ...en, formats: { 1: { title: { color: '#132535' } } } }, () => {})
  const restored = saveEdits({ ...editModel(), formats: { 0: { title: {} }, 1: { title: {} } } }, () => {})
  assert.equal(restored.count, 2)
  assert.equal(read(main), start)
  assert.match(read(section), /^@format {"en":/)
  assert.equal(editModel('en-index.html').pages[1].styles.title.color, '#132535')
})
test('reject forged elements, CSS and unbounded values before writing', (t) => {
  const { read } = project(t),
    before = read(main),
    m = editModel()
  for (const formats of [
    { 0: { title: { size: 241 } } },
    { 0: { title: { x: 0 } } },
    { 0: { title: { color: '#abcdef;position:absolute' } } },
    { 0: { figure: { scale: 90 } } },
    { 9: { title: { size: 44 } } },
    { 0: { title: { size: '40px' } } },
  ]) {
    assert.throws(() => saveEdits({ ...m, formats }, () => {}))
  }
  assert.equal(read(main), before)
})

test('two identical inline figures have separate placements across durations and stay out of notes', (t) => {
  const f = project(t)
  f.pictures()
  const m = editModel()
  assert.match(m.pages[4].html, /data-format="copy2.img1"/)
  const start = f.read(section)
  const placement = { x: 12, y: -24, scale: 80 }
  const formats = { 3: { figure: placement }, 4: { 'copy2.img1': placement } }
  assert.throws(() => saveEdits({ ...m, formats: { 4: { 'copy1.img1': { scale: -2 } } } }, () => {}))
  assert.throws(
    () =>
      saveEdits({ ...m, formats }, () => {
        throw Error('rollback')
      }),
    /rollback/,
  )
  assert.equal(f.read(section), start)
  const saved = saveEdits({ ...m, formats }, () => {})
  assert.equal(saved.count, 2)
  const short = editModel('version-5.html')
  assert.deepEqual(short.pages[3].styles, { 'copy2.img1': placement })
  const output = renderDeck(loadVersions()[0], { notes: false })
  assert.equal((output.match(/translate:12px -24px;scale:0.8/g) || []).length, 2)
  assert.doesNotMatch(output, /data-format|data-edit-id|Notes only|仅讲者可见/)
  assert.throws(() => saveEdits({ ...m, formats }, () => {}), { status: 409 })
  saveEdits({ ...saved.model, formats: { 3: { figure: {} }, 4: { 'copy2.img1': {} } } }, () => {})
  assert.equal(f.read(section), start)
})

test('overlapping selections compose and clear only the exact range', () => {
  const red = mark([], 1, 6, { color: '#db1334' })
  const bold = mark(red, 2, 4, { bold: true })
  assert.deepEqual(
    bold.map((r) => [r.start, r.end]),
    [
      [1, 2],
      [2, 4],
      [4, 6],
    ],
  )
  assert.ok(sameRuns(mark(bold, 2, 4, { bold: false }), red))
  assert.deepEqual(mark(bold, 2, 4, null), [
    { start: 1, end: 2, color: '#db1334' },
    { start: 4, end: 6, color: '#db1334' },
  ])
  assert.deepEqual(spliceRuns(red, 0, 0, 2), [{ start: 3, end: 8, color: '#db1334' }])
  assert.deepEqual(spliceRuns(red, 2, 4, 1), [{ start: 1, end: 5, color: '#db1334' }])
  assert.deepEqual(spliceRuns(red, 0, 8, 0), [])
  assert.deepEqual(difference('aaaa', 'aaaaa', { start: 0, end: 0 }), { start: 0, end: 0, length: 1 })
})
test('selection styles survive variable substitution, include files and edits in other languages', (t) => {
  const { read } = project(t)
  const en = editModel('en-index.html')
  const run = { start: 3, end: 5, color: '#ab1234', italic: true, bold: true, underline: true }
  saveEdits(
    {
      ...en,
      formats: { 0: { 'copy1.p1.strong1': { runs: [run] } }, 2: { 'copy1.p1.strong1': { runs: [run] } } },
    },
    () => {},
  )
  const short = editModel('version-5.html')
  saveEdits({ ...short, changes: { [unit(short, 'A. Li')]: 'Dr. A. Li' } }, () => {})
  const views = loadVersions()
  for (const v of views) {
    const out = renderDeck(v, { notes: false })
    assert.doesNotMatch(out, /data-edit-id|data-offset|@format/)
    if (v.meta.lang === 'en')
      assert.equal((out.match(/color:#ab1234;[^>]*>Li<\/span>/g) || []).length, v.minutes === 5 ? 1 : 2)
    else assert.doesNotMatch(out, /color:#ab1234;/)
  }
  assert.match(read(section), /"start":7,"end":9/)
})
test('invalid styling and split Unicode characters are rejected before writing', (t) => {
  const { read, write } = project(t)
  write(main, '---\ntitle: Demo\n---\n# A🔬B\n')
  const m = editModel(),
    raw = read(main)
  for (const runs of [
    [{ start: 1, end: 2, bold: true }],
    [{ start: 0, end: 10, italic: true }],
    [{ start: 1, end: 3, color: 'red;display:none' }],
    [{ start: -1, end: 3, bold: true }],
    [{ start: 0, end: 3, bold: 'true' }],
    [
      { start: 0, end: 3, size: 60 },
      { start: 1, end: 4, underline: true },
    ],
  ]) {
    assert.throws(() => saveEdits({ ...m, formats: { 0: { title: { runs } } } }, () => {}))
  }
  assert.equal(read(main), raw)
  saveEdits({ ...m, formats: { 0: { title: { runs: [{ start: 1, end: 3, underline: true }] } } } }, () => {})
  assert.match(renderDeck(loadVersions()[0]), /underline;[^>]*>🔬<\/span>/)
})
