import { parseFragment, serialize } from 'parse5'
import { formatTree } from './format.mjs'
import { Marked } from 'marked'
import katex from 'marked-katex-extension'
import { parse } from 'yaml'

import { escape } from './common.mjs'
export { escape }
import { formattedRef } from './references.mjs'
import { readFileSync, existsSync } from 'node:fs'
import { plot, ablation } from './plots.mjs'
import { derivation } from './derive.mjs'
import { scene } from './scene.mjs'
import { vector } from './vector.mjs'
const pad = (n) => String(n).padStart(2, '0')
// A fenced "bars" block is an editable chart. "model" adds a live slope to each bar.
function chart(text, interactive) {
  const {
    rows,
    unit = '',
    label = '',
    min = 0,
    max = 100,
    step = 1,
    value = 0,
    decimals = 0,
    best = 'max',
  } = parse(text)
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some((r) => !Array.isArray(r) || !Number.isFinite(r[1]) || !Number.isFinite(r[2] ?? 0)) ||
    ![min, max, step, value].every(Number.isFinite) ||
    !['min', 'max'].includes(best) ||
    !Number.isInteger(decimals) ||
    !(max > min && step > 0 && decimals >= 0 && decimals <= 6) ||
    (interactive && (value < min || value > max))
  )
    throw Error('请检查图表的 rows、min、max、step 和 decimals')
  return `<div class="chart" data-best="${escape(best)}" data-unit="${escape(unit)}" data-digits="${decimals}">
    ${rows
      .map(
        ([name, intercept, slope = 0]) => `<div class="datum" data-base="${intercept}" data-rate="${slope}">
      <span>${escape(name)}</span><div class="track"><i></i></div><output></output></div>`,
      )
      .join('')}
    ${
      interactive
        ? `<label class="slider" data-prevent-swipe><span>${escape(label)}</span><output></output>
    <input type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`
        : ''
    }
  </div>`
}

function markdown(page) {
  let instance = 0
  const md = new Marked({ gfm: true })
  md.use(katex({ throwOnError: true, nonStandard: true, output: 'htmlAndMathml' }))
  md.use({
    extensions: [
      {
        name: 'icon',
        level: 'inline',
        start(src) {
          return src.indexOf(':icon[')
        },
        tokenizer(src) {
          const match = /^:icon\[([a-z0-9-]+)\]/.exec(src)
          if (match) return { type: 'icon', raw: match[0], name: match[1] }
        },
        renderer(token) {
          const path = 'node_modules/lucide-static/icons/' + token.name + '.svg'
          if (!existsSync(path)) throw Error('未知 Lucide 图标 ' + token.name)
          return readFileSync(path, 'utf8')
            .trim()
            .replace(/^[\s\S]*?<svg/, '<svg aria-hidden="true"')
        },
      },
    ],
    renderer: {
      code({ lang, text }) {
        if (lang === 'bars' || lang === 'model') return chart(text, lang === 'model')
        if (lang === 'derive') return derivation(parse(text))
        if (lang === 'scene3d') return scene(parse(text))
        if (lang === 'plot') return plot(parse(text))
        if (lang === 'ablation') return ablation(parse(text))
        if (lang === 'vector') return vector(parse(text), 'figure-' + page + '-' + ++instance + '-')
        return false
      },
    },
  })

  return md
}
function media(p, bg, md) {
  const pos = escape(p.position || '50% 50%')
  const props = `style="object-position:${pos}"`
  const alt = escape(p.alt || p.caption || '')
  let content = p.image ? `<img src="${escape(p.image)}" alt="${alt}" ${props}>` : ''
  if (p.video) {
    content = `<video muted loop playsinline preload="none" data-autoplay ${bg ? '' : 'controls'}
      ${p.image ? `poster="${escape(p.image)}"` : ''} aria-label="${alt}" ${props} src="${escape(p.video)}"></video>`
  }
  if (!content) return ''
  if (bg) return `<div class="backdrop">${content}</div>`
  return `<figure>${content}${p.caption ? '<figcaption>' + md.parseInline(p.caption) + '</figcaption>' : ''}</figure>`
}

export function renderSlide(deck, p, i, notes = true) {
  const raw = renderBare(deck, p, i, notes)
  const styles = p.format?.[deck.meta.lang]
  return styles ? serialize(formatTree(parseFragment(raw), styles)) : raw
}

export function renderBare(deck, p, i, notes = true) {
  const md = markdown(i)
  const { meta, chapters, slides, mainCount } = deck
  const hero = ['cover', 'chapter', 'closing'].includes(p.layout)
  const name = p.label || (p.layout === 'cover' ? meta.event : p.layout === 'closing' ? '' : p.chapter)
  const header = `<header>${name ? '<div class="eyebrow">' + escape(name) + '</div>' : ''}
    <h1>${md.parseInline(p.title)}</h1></header>`
  const blocks = p.columns.map((c) => {
    const html = md.parse(c)
    // First point stays visible when entering a page.
    let first = true
    const body = p.steps
      ? html.replace(/<li>/g, () => {
          if (first) {
            first = false
            return '<li>'
          }
          return '<li class="fragment">'
        })
      : html
    return '<div class="copy">' + body + '</div>'
  })
  let attachment = ''
  if (p.material && !p.image) {
    const { type, src, options = {} } = p.material
    const opts = { ...options, alt: p.alt }
    const component =
      type === 'scene3d'
        ? scene({ ...opts, src })
        : type === 'vector'
          ? vector({ ...opts, src }, 'asset-' + i + '-')
          : type === 'plot'
            ? plot({ ...opts, csv: src })
            : ablation({ ...opts, csv: src })
    attachment =
      '<div class="attachment">' +
      component +
      '<div class="asset-caption">' +
      md.parseInline(p.caption) +
      '</div></div>'
  }
  const content = p.entries
    ? '<ol class="bib-list">' +
      p.entries.map((e) => '<li>' + formattedRef(e, md, true) + '</li>').join('') +
      '</ol>'
    : (attachment && p.columns.length === 1 && !p.columns[0] ? '' : blocks.join('')) +
      attachment +
      (hero ? '' : media(p, false, md))
  const target = (index) => '#' + (slides[index].id || index + 1)
  const outline = p.outline
    ? '<nav class="outline">' +
      chapters
        .filter((ch) => slides.some((s) => s.chapter === ch && !s.appendix))
        .map(
          (ch, n) =>
            `<a href="${target(slides.findIndex((s) => s.chapter === ch))}"><span>${pad(n + 1)}</span>${escape(ch)}</a>`,
        )
        .join('') +
      '</nav>'
    : ''
  const count = p.appendix ? 'A' + pad(i + 1 - mainCount) : pad(i + 1)
  const total = p.appendix ? slides.length - mainCount : mainCount
  const credit = [
    p.credit && md.parseInline(p.credit),
    ...(p.citations ?? []).map((c) => formattedRef(c, md)),
  ]
    .filter(Boolean)
    .join('　')
  const foot = `<footer><nav>${chapters
    .map((ch) => {
      const index = slides.findIndex((s) => s.chapter === ch)
      return `<a href="${target(index)}" ${ch === p.chapter ? 'aria-current="true"' : ''}>${escape(ch)}</a>`
    })
    .join('')}</nav><span class="pages"><b>${count}</b> / ${pad(total)}</span></footer>`
  return `<section class="sheet ${p.layout} ${escape(p.class || '')}" ${p.theme ? 'data-theme="' + p.theme + '"' : ''} data-tags="${escape([p.tags, p.asset, ...(p.citations || []).map((c) => [c.key, c.record?.title, c.record?.venue].filter(Boolean).join(' '))].filter(Boolean).join(' '))}" ${p.appendix ? 'data-appendix' : ''} data-page="${i + 1}" ${p.id ? `id="${p.id}"` : ''}>
    ${hero ? media(p, true, md) : ''}
    <div class="paper">
      ${header}
      ${outline}
      <div class="body ${blocks.length === 2 ? 'columns' : ''}">${content}</div>
      ${p.takeaway ? '<div class="takeaway">' + md.parseInline(p.takeaway) + '</div>' : ''}
      <div class="source">${credit}</div>
      ${hero ? '' : foot}
    </div>
    ${notes && p.notes ? '<aside class="notes">' + md.parse(p.notes) + '</aside>' : ''}
  </section>`
}

export const head = (title, lang) => `<!doctype html>
<html lang="${escape(lang || 'zh-CN')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="data:,">
<title>${escape(title)}</title>`

export function renderDeck(deck, { notes = true, planner = false, project } = {}) {
  const { meta, slides } = deck
  const settings = notes
    ? {
        planner,
        project,
        minutes: deck.minutes,
        plan: deck.plan,
        optional: slides.map((p) => !!p.optional),
        alternates: deck.alternates,
        mainCount: deck.mainCount,
        slug: deck.slug,
        chapters: slides.map((s) => s.chapter),
      }
    : null
  return `${head(meta.title + (notes && deck.minutes ? ' · ' + deck.minutes + ' min' : ''), meta.lang)}
<link rel="stylesheet" media="screen" href="lib/reveal.css">
<link rel="stylesheet" href="lib/katex.min.css">
<link rel="stylesheet" href="theme.css">
${notes ? '<link rel="stylesheet" href="rehearsal.css">' : ''}
</head>
<body ${notes ? 'data-guide="layouts.html"' : ''} data-theme="${meta.theme || 'light'}" style="${meta.accent ? '--accent:' + escape(meta.accent) : ''}">
<main class="reveal"><div class="slides">
${slides
  .map((p, i) => {
    try {
      return renderSlide(deck, p, i, notes)
    } catch (e) {
      throw Error(p.where + ' · ' + e.message)
    }
  })
  .join('\n')}
</div></main>
<script src="lib/reveal.js"></script>
<script src="features.js"></script>
<script src="advanced.js"></script>
${notes ? '<script type="application/json" id="timing">' + JSON.stringify(settings).replaceAll('<', '\\u003c') + '</script><script src="rehearsal.js"></script>' : ''}
<script src="player.js"></script>
</body></html>`
}
