import test from 'node:test'
import assert from 'node:assert/strict'
import { readVersions } from '../scripts/source.mjs'
import { renderDeck } from '../scripts/render.mjs'
import { resources } from '../scripts/files.mjs'
import { loadMedia } from '../scripts/media.mjs'
import { scene } from '../scripts/scene.mjs'
import { derivation } from '../scripts/derive.mjs'
const input = (body) =>
  '---\ntitle: 演示\nlanguages: [zh-CN, en]\ntranslations:\n  en:\n    title: Demo\ndurations: [5,10]\n---\n' +
  body
test('every duration gets both languages and stable independent public links', () => {
  const editions = readVersions(
    input(`@id intro
@takeaway [[[更多 || More]]](#data)
# {{title}}
---
@lang zh
@id data
# 数据
---
@lang en
@id data
# Evidence
---
@min 10
@optional
# [[方法 || Methods]]`),
  )
  assert.deepEqual(
    editions.map((d) => d.slug),
    ['talk-5min', 'talk-10min', 'talk-en-5min', 'talk-en-10min'],
  )
  assert.equal(editions[1].alternates[0].url, 'en-index.html')
  assert.equal(editions[3].slides.at(-1).optional, true)
  for (const deck of editions) {
    const { html } = resources(renderDeck(deck, { notes: false }), deck)
    if (deck.meta.lang === 'en') {
      assert.match(html, /Evidence/)
      assert.doesNotMatch(html, /数据|演示|更多/)
    } else assert.doesNotMatch(html, /Evidence|More/)
    assert.doesNotMatch(html, /rehearsal\.js|type="application\/json" id="timing"/)
  }
  assert.throws(() => readVersions(input('# [[翻译 || ]]')), /双语内容/)
})
test('media assets have edition-specific numbering and repeated uses share their first anchor', () => {
  const catalog = loadMedia('docs/examples/materials.yml')
  const [quick, long] = readVersions(
    input(
      '# See [[ref:curve]]\n---\n@min 10\n@asset flight\n# Model\n---\n@asset curve\n@id chart\n# Chart\n---\n@asset curve\n# Again',
    ),
    { catalog, refs: { curve: 'Source' } },
  )
  assert.match(quick.slides[0].title, /图 1.*#chart/)
  assert.match(long.slides[0].title, /图 2.*#chart/)
  assert.equal(long.slides.at(-1).caption, long.slides[2].caption)
  assert.match(renderDeck(quick), /class="plot line"/)
  assert.throws(() => readVersions(input('# See [[ref:missing]]')), /未展示素材/)
  assert.throws(() => readVersions(input('@asset missing\n# Image')), /没有素材/)
})
test('multiple derivation steps reveal in order and preserve math', () => {
  const html = derivation({ steps: [{ tex: 'x=1' }, { tex: 'y=<<x+1>>', note: '<note>' }] })
  assert.match(html, /proof-step fragment/)
  assert.match(html, /enclosing math-change/)
  assert.match(html, /&lt;note&gt;/)
  assert.throws(() => derivation({ steps: [{ tex: '\\badmath{' }] }))
})
test('3D scene embeds local coordinates, faces and sample times only', () => {
  const html = scene({
    src: 'docs/examples/probe.obj',
    cloud: 'docs/examples/surface.csv',
    trajectory: 'docs/examples/track.csv',
    follow: true,
  })
  const geometry = JSON.parse(html.match(/class="geometry">(.+?)<\/script>/)[1])
  assert.equal(geometry.triangles.length, 384)
  assert.equal(geometry.points.length, 1247)
  assert.equal(geometry.path.length, 181)
  assert.equal(geometry.path.at(-1)[3], 12)
  assert.doesNotMatch(html, /docs\/examples/)
  assert.throws(() => scene({ src: 'docs/examples/curve.csv' }), /坐标/)
})
