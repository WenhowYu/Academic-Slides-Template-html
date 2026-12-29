import { head, escape } from './render.mjs'
import { parse } from 'parse5'

const pad = (n) => String(n).padStart(2, '0')
const clock = (n) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
function headings(html) {
  const result = []
  const content = (node) =>
    node.nodeName === '#text'
      ? node.value
      : node.tagName === 'svg' || node.tagName === 'math'
        ? ''
        : (node.childNodes || []).map(content).join('')
  function collect(node) {
    if (node.tagName === 'header') {
      const h = node.childNodes.find((n) => n.tagName === 'h1')
      if (h) result.push(content(h))
    } else for (const child of node.childNodes ?? []) collect(child)
  }
  collect(parse(html))
  return result
}

export function planner(previews) {
  const panels = previews.map(({ deck, html }) => {
    const { mainCount, plan, slides, minutes, isDefault, preview } = deck
    const titles = headings(html)
    const peak = Math.max(1, ...plan)
    const rows = slides.map((page, i) => {
      const href = preview + '#' + (page.id || i + 1)
      const n = page.appendix ? 'A' + pad(i - mainCount + 1) : pad(i + 1)
      return `<li><a href="${href}"><span>${n}</span><div>${(page.optional ? '◇ ' : '') + escape(titles[i] || page.title)}<i style="width:${(plan[i] * 100) / peak}%"></i></div><time>${page.appendix ? '附录' : plan[i] ? clock(plan[i]) : '—'}</time></a></li>`
    })
    const spare = (minutes || 0) * 60 - plan.reduce((a, b) => a + b, 0)
    return `<section><header><h2>${minutes ? minutes + ' <small>分钟</small>' : '自由时长'}${isDefault ? ' <em>默认</em>' : ''}</h2>
      <p>${escape(deck.meta.lang)}　·　${mainCount} 页正文　·　${slides.length - mainCount} 页附录${spare > 0 ? '　·　预留 ' + clock(spare) : ''}</p></header>
      <a class="launch" href="${preview}">打开放映 <span>→</span></a>
      <ol>${rows.join('')}</ol></section>`
  })
  return (
    head('时长与排练 · ' + previews[0].deck.meta.title) +
    `
<link rel="stylesheet" href="theme.css">
<link rel="stylesheet" href="planner.css">
</head>
<body class="planner" data-theme="light"><main>
<nav><span>RESEARCH SLIDES　 /　排练</span><a href="quality.html">质量检查 ↗</a><a href="media.html">论文素材 ↗</a><a href="lab.html">功能示例 ↗</a><a href="layouts.html">版式库 ↗</a></nav>
<h1>${escape(previews[0].deck.meta.title)}</h1>
<p>选择时长，或点击页名从该页开始。进入放映后按 <kbd>R</kbd> 开始或暂停排练，<kbd>Shift</kbd> + <kbd>R</kbd> 结束，<kbd>S</kbd> 查看历史。</p>
${[...new Set(previews.map((x) => x.deck.meta.lang))].map((lang) => '<h3>' + escape(lang) + '</h3><div class="choices">' + panels.filter((_, i) => previews[i].deck.meta.lang === lang).join('') + '</div>').join('')}
<footer>每行显示该页计划用时（分:秒）。附录单独计时。排练记录仅存于当前浏览器。</footer>
</main></body></html>`
  )
}
