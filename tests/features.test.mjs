import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readDeck } from '../scripts/source.mjs'
import { renderDeck } from '../scripts/render.mjs'
import { resources } from '../scripts/files.mjs'
import { loadBibliography, bibEntries } from '../scripts/references.mjs'
import { plot, ablation } from '../scripts/plots.mjs'
import { vector } from '../scripts/vector.mjs'

const doc = (text, options) => readDeck('---\ntitle: Example\n---\n' + text, options)
const entries = bibEntries(String.raw`@inproceedings{first,
author={Zhang, Ming and Lee, Anna}, title={Research on {SVG} \& charts},
booktitle={Test venue}, year={2023}, doi={10.1000/example}, abstract={SECRET}}
@article{second,title={Another title},author={{Research Group}},year={2025}}
@book{unused,title={DO NOT EXPORT},file={private}}
`)

test('only cited fields enter shared HTML, and numeric references follow first use', () => {
  const content =
    `# Test [@second]

More [@first] [@second]

` +
    '`[@code]`' +
    `

>>>
[@unused]
---
@cite first, text
# Next
---
@layout references
# References`
  const deck = doc(content, { loadBib: () => entries, refs: { text: 'Dataset' } })
  assert.deepEqual(
    deck.slides.at(-1).entries.map((e) => [e.key, e.index]),
    [
      ['second', 1],
      ['first', 2],
      ['text', 3],
    ],
  )
  const shared = renderDeck(deck, { notes: false })
  assert.match(shared, /https:\/\/doi.org\/10.1000\/example/)
  assert.match(shared, /Ming Zhang, Anna Lee, Test venue, 2023/)
  assert.match(shared, /Research on SVG &amp; charts/)
  assert.doesNotMatch(shared, /SECRET|DO NOT EXPORT|private/)
  assert.match(shared, /<code>\[@code\]<\/code>/)
})
test('books can be combined and duplicate keys fail', () => {
  assert.equal(loadBibliography(['docs/examples/library.bib']).curve.year, '2025')
  assert.throws(() => loadBibliography(['docs/examples/library.bib', 'docs/examples/library.bib']), /重复/)
  assert.throws(() => doc('# A', { refs: { first: 'x' }, loadBib: () => entries }), /重复/)
  assert.throws(() => bibEntries('@misc{x,title={1}}\n@misc{x,title={2}}'), /重复/)
  assert.throws(() => doc('# X [@bad]'), /第 1 段.*bad/)
})
test('references paginate and generated page names participate in link checks', () => {
  const refs = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' }
  const body = '@cite e b d a c\n# [Next](#refs-2)\n---\n@appendix\n@layout references\n@id refs\n# Titles'
  const deck = doc(body, { refs })
  assert.equal(deck.mainCount, 1)
  assert.equal(deck.slides[2].entries[0].index, 5)
  assert.equal(deck.slides[2].id, 'refs-2')
  resources(renderDeck(deck), deck)
  assert.throws(() => doc(body + '\n---\n@id refs-2\n# Conflict', { refs }), /重名/)
})
test('chart scales include error bars and require numeric data', () => {
  const data = {
    rows: [
      ['t', 'value', 'error'],
      [1, 5, 1],
      [2, 7, 2],
    ],
    x: 't',
    series: [{ y: 'value', error: 'error' }],
  }
  assert.match(plot(data), /± 2/)
  assert.match(plot({ ...data, type: 'bar' }), /class="plot bar"/)
  assert.doesNotMatch(plot({ ...data, type: 'scatter' }), /<polyline/)
  assert.throws(() => plot({ ...data, domain: [4, 8] }), /domain/)
  assert.throws(() => plot({ ...data, series: ['missing'] }), /找不到列/)
  assert.throws(() => plot({ ...data, rows: [data.rows[0], [1, '', 1]] }), /数值/)
  assert.throws(() => plot({ ...data, rows: [data.rows[0], [1, 2, -1]] }), /非负/)
  assert.equal(
    ablation({ csv: 'docs/examples/ablation.csv', best: { '延迟 (ms)': 'min' } }).match(/<strong>/g).length,
    2,
  )
})
test('SVG references are isolated for every instance', () => {
  const settings = { src: 'docs/examples/pipeline.svg', steps: [['encoding', 'Feature extraction']] }
  const html = vector(settings, 'demo-')
  assert.match(html, /<use href="#demo-sample"/)
  assert.match(html, /url\(#demo-head\)/)
  assert.match(html, /data-focus="0"/)
  assert.throws(() => vector({ ...settings, steps: [['absent', 'name']] }, 'demo-'), /absent/)
  assert.throws(() => vector({ ...settings, steps: [...settings.steps, ...settings.steps] }, 'd-'), /重复/)
})
test('icons and themes are validated and code literals are preserved', () => {
  const html = renderDeck(doc('@theme ocean\n# :icon[atom] Science\n\n`:icon[atom]`'))
  assert.equal(html.match(/lucide-atom/g).length, 1)
  assert.match(html, /data-theme="ocean"/)
  assert.throws(() => doc('@theme typo\n# Test'), /未知主题/)
  assert.throws(() => renderDeck(doc('# :icon[not-a-valid-name]')), /未知 Lucide/)
})
test('demo renders with embedded data, no external resources and no user sources', () => {
  const deck = readDeck(readFileSync('docs/examples/features.md', 'utf8'), { loadBib: loadBibliography })
  const { files, html } = resources(renderDeck(deck, { notes: false }), deck)
  assert.equal(files.size, 0)
  assert.match(html, /class="series s0"/)
  assert.doesNotMatch(html, /class="notes"|docs\/examples\//)
})
