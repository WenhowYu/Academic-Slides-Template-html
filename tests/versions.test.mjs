import test from 'node:test'
import assert from 'node:assert/strict'
import { readDeck, readVersions } from '../scripts/source.mjs'
import { renderDeck } from '../scripts/render.mjs'
import { resources } from '../scripts/files.mjs'
import { budget } from '../scripts/timing.mjs'
const input = (body, settings = 'durations: [10, 5]\ndefaultDuration: 5') =>
  '---\ntitle: Talk\n' + settings + '\n---\n' + body
test('one source filters before numbering citations or generating handouts', () => {
  const source = input(`@layout cover
@time 0:30
@outline
# Title
---
@min 10
@chapter Private chapter
@id result
@cite secret
# Long version
---
@only 5
@id result
# Short version
---
# Shared [@common]
---
@appendix
@layout references
# Works`)
  const [quick, full] = readVersions(source, { refs: { secret: 'SECRET', common: 'Common' } })
  assert.deepEqual([quick.minutes, quick.preview, full.preview], [5, 'index.html', 'version-10.html'])
  assert.deepEqual(quick.plan, [30, 135, 135, 0])
  assert.deepEqual(full.plan, [30, 285, 285, 0])
  assert.equal(quick.slides.at(-1).entries[0].index, 1)
  assert.equal(full.slides.at(-1).entries[1].index, 2)
  const shared = resources(renderDeck(quick, { notes: false }), quick).html
  assert.doesNotMatch(shared, /SECRET|Long version|Private chapter|id="timing"|rehearsal\.js|rehearsal\.css/)
  assert.match(shared, /Short version/)
})
test('section files, appendix boundaries and empty bibliographies respect the version', () => {
  const [brief, full] = readVersions(input('# Start\n---\n@include sections/method.md'), {
    refs: { c: 'Paper' },
    loadSection: () =>
      '@min 10\n@cite c\n# Method\n---\n@appendix\n@min 10\n# Extras\n---\n# Backup\n---\n@layout references\n# References',
  })
  assert.deepEqual([brief.mainCount, brief.slides.length, full.mainCount, full.slides.length], [1, 2, 2, 5])
  assert.equal(brief.plan[1], 0)
  const [bad] = readVersions(input('# [Link](#detail)\n---\n@min 10\n@id detail\n# X'))
  assert.throws(() => resources(renderDeck(bad), bad), /跳转目标不存在 #detail/)
})
test('invalid version selectors, weights and timing conflicts fail with a helpful message', () => {
  for (const spec of [
    'durations: []',
    'durations: [1, 1]',
    'durations: [10.5]',
    'durations: [1]\ndefaultDuration: 3',
  ]) {
    assert.throws(() => readVersions(input('# Title', spec)), /durations|defaultDuration/)
  }
  for (const directive of [
    '@min 11',
    '@only 20',
    '@only 5\n@min 5',
    '@weight 0',
    '@time 1:60',
    '@time 301',
    '@time 5:00\n@weight 2',
  ]) {
    assert.throws(() => readVersions(input(directive + '\n# X')), /5 分钟版/)
  }
})
test('weighted allocation uses whole seconds and leaves an explicit buffer for fixed-only plans', () => {
  for (let n = 1; n <= 50; n++) {
    const plan = budget(
      Array.from({ length: n }, (_, i) => ({ weight: String(i + 1) })),
      1,
    )
    assert.equal(
      plan.reduce((a, b) => a + b, 0),
      60,
    )
    assert.ok(plan.every((s) => Number.isInteger(s) && s > 0))
  }
  assert.deepEqual(budget([{ time: '45' }, { time: '1:00' }, { appendix: true }], 5), [45, 60, 0])
  const legacy = readDeck(input('# Old', 'file: old'))
  assert.equal(legacy.slug, 'old')
  assert.deepEqual(legacy.plan, [0])
})
