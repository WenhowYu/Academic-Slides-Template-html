import test from 'node:test'
import assert from 'node:assert/strict'
import { readDeck } from '../scripts/source.mjs'
import { renderDeck } from '../scripts/render.mjs'
import { resources } from '../scripts/files.mjs'
import { guide } from '../scripts/guide.mjs'

const parse = (body, options) => readDeck('---\ntitle: A talk\nauthor: Chen\n---\n' + body, options)
const html = (deck, opts) => resources(renderDeck(deck, opts), deck).html

test('reordering slides does not break named navigation or treat the appendix as a main chapter', () => {
  for (const prefix of ['', '# Extra\n---\n']) {
    const deck = parse(
      prefix +
        '@layout cover\n@outline\n# {{title}}\n---\n@chapter Results\n@id results\n# A\n[Proof](#proof)\n---\n@appendix\n@id proof\n# B',
    )
    const out = html(deck)
    assert.equal(deck.mainCount, prefix ? 3 : 2)
    assert.match(out, /href="#results"/)
    assert.match(out, /href="#proof"/)
    assert.doesNotMatch(out.match(/class="outline"[\s\S]+?<\/nav>/)[0], /proof/)
    assert.match(out, /A01<\/b> \/ 01/)
  }
})

test('include files share metadata, citations and chapter order', () => {
  const deck = parse('@include sections/a.md\n---\n# More', {
    loadSection: () => '@chapter Demo\n@cite ref\n# {{author}}',
    refs: { ref: '[A. Author](https://example.org/)' },
  })
  assert.equal(deck.slides[1].chapter, 'Demo')
  assert.match(html(deck), /A\. Author/)
  assert.match(html(deck), /<h1>Chen<\/h1>/)
})

test('public render excludes notes before parsing markup, and drafts never enter the deck', () => {
  const deck = parse(
    '# Hello\n>>>\nPRIVATE_NOTE\n\n<aside>nested</aside>\n\nSECRET_END\n---\n@draft\n# Unpublished\n![image](assets/not-ready.png)',
  )
  assert.equal(deck.slides.length, 1)
  assert.match(html(deck), /PRIVATE_NOTE/)
  assert.doesNotMatch(
    html(deck, { notes: false }),
    /PRIVATE_NOTE|SECRET_END|Unpublished|data-guide|not-ready\.png/,
  )
})

test('fenced examples, formula groups and inline code stay intact', () => {
  const deck = parse(
    '# Test\n\n```txt\n---\n+++\n>>>\n{{missing}}\n```\n\n`{{demo}}` and $x^{{n}}$\n\n$$\n\\frac{{x}}{{y}}\n$$',
  )
  assert.equal(deck.slides.length, 1)
  assert.equal(deck.slides[0].columns.length, 1)
  assert.equal(deck.slides[0].notes, '')
  assert.match(html(deck), /class="katex"/)
})

test('unresolvable navigation and media fail with a source location', () => {
  assert.throws(() => html(parse('# A\n[no](#wrong)')), /slides.md 第 1 段.*#wrong/)
  assert.throws(() => html(parse('# A\n[no](#2)')), /跳转目标/)
  assert.throws(() => html(parse('@image assets/missing-42.png\n# A')), /找不到素材/)
  assert.throws(() => html(parse('# A\n![](assets\\/..\\/slides.md)')), /相对路径/)
  assert.throws(() => parse('@video assets/movie.mp4\n# A'), /静态封面/)
})

test('duplicates and missing references fail early', () => {
  assert.throws(() => parse('@id one\n# A\n---\n@id one\n# B'), /页名重复/)
  assert.throws(() => parse('@cite absent\n# A'), /references.yml/)
  assert.throws(() => parse('@layout weird\n# A'), /未知版式/)
  assert.throws(() => parse('# A\n\n$$\nx'), /结束标记/)
  assert.throws(() => parse('# {{missing}}'), /未定义变量/)
})

test('the copyable layout guide has no dependencies on personal figures', () => {
  const page = guide()
  assert.equal(page.match(/<button type="button">复制 Markdown<\/button>/g).length, 30)
  assert.doesNotMatch(page, /<(?:video|img) [^>]*src="assets\//)
  assert.match(page, /data-rate="2"/)
  assert.match(page, /data-preview-theme="oxford"/)
  assert.match(page, /data-filter="cards"/)
})

test('all extended academic layouts and curated themes compile cleanly', () => {
  const extended = [
    '@layout metrics\n# KPI\n- **94%** Accuracy',
    '@layout cards\n@class matrix\n# Matrix\n- **A** One\n- **B** Two',
    '@layout timeline\n# Roadmap\n1. **2024** First\n2. **2025** Next',
    '@layout quote\n# Insight\n> Key thesis statement.',
    '@layout theorem\n# Theorem 1\n$$x=1$$\n+++\n- **Note** Details',
    '@layout highlight\n# Impact\n**3x**\nFaster\n+++\n- **Why** Reason',
    '@layout gallery\n# Visuals\n- **Case 1** Desc',
  ].join('\n---\n')
  for (const theme of ['light', 'cobalt', 'paper', 'slate', 'sage', 'oxford', 'dark', 'ocean']) {
    const deck = readDeck(`---\ntitle: Deck\ntheme: ${theme}\n---\n${extended}`)
    const out = renderDeck(deck)
    assert.match(out, new RegExp(`data-theme="${theme}"`))
    assert.equal(deck.slides.length, 7)
  }
})
