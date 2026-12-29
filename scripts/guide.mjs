import { read } from './files.mjs'
import { readDeck } from './source.mjs'
import { head, renderSlide, escape } from './render.mjs'

const catalog = [
  ['深色封面', 'structure', '@layout cover', '深色主视觉封面，右侧可配可点击章节目录'],
  ['浅色极简封面', 'structure', '@class light-cover', '瑞士极简亮底封面，适合高亮度会议厅或书卷风格'],
  ['章节分节页', 'structure', '@layout chapter', '切换报告大章节时的视觉停顿页'],
  ['结束与致谢', 'structure', '@layout closing', '收尾、致谢与 Q&A 停留页'],
  ['核心指标 KPI', 'cards', '@layout metrics', '2–4 个大号核心数字卡片，一眼看清定量收益'],
  ['三栏贡献卡片', 'cards', '@layout cards', '用图标 + 卡片并列展示核心贡献、模块或挑战'],
  ['编号四卡片网格', 'cards', '@class numbered', '2×2 自动编号卡片，适合四维度拆解或系统框架'],
  ['四象限对比矩阵', 'cards', '@class matrix', '2×2 文献定位或范式对比，末格自动突出本文方法'],
  ['焦点结论分栏', 'cards', '@layout highlight', '左侧深色核心论断/指标卡，右侧三条证据支撑'],
  ['双栏对比', 'cards', '@layout plain + +++', '左右卡片分栏，适合假设对照或方案比较'],
  ['科研图标分栏', 'cards', ':icon[...]', '结合离线 Lucide 科研图标强调小节主题'],
  ['核心论点引言', 'cards', '@layout quote', '大字号编辑部风格金句、核心洞见或文献引语'],
  ['水平流程路线图', 'flow', '@layout timeline', '横向时间轴或方法演进路线，支持分步展开'],
  ['编号步骤列表', 'flow', '@layout rows', '纵向步骤条，适合实验流程与方法流水线'],
  ['左文右图', 'visual', '@layout split', '经典科研讲解页：左栏读图要点，右栏主图'],
  ['右文左图', 'visual', '@class reverse', '左右互换版式，打破连续同类页面的视觉疲劳'],
  ['宽屏视频演示', 'visual', '@layout wide', '全宽大图或静音循环实验回放视频'],
  ['双图对照', 'visual', '@layout compare', '并排对比实验前后或基线与本文视觉效果'],
  ['多图结果画廊', 'visual', '@layout gallery', '支持 3 图并排或 2×2 网格，突破双栏图片限制'],
  ['核心数学公式', 'academic', '@layout focus', '带左强调框的独立公式卡，聚焦核心目标函数'],
  ['定理与直观解释', 'academic', '@layout theorem', '左侧形式化定理/假设框，右侧直观含义与边界条件'],
  ['分步公式推导', 'academic', '```derive', '逐行展开推导过程并高亮关键变换项'],
  ['学术数据表格', 'data', 'Markdown table', '紧凑规范的实验主结果表，支持数字等宽对齐'],
  ['横向条形图', 'data', '```bars', '纯 Markdown 绘制简洁横向柱图并自动标优'],
  ['交互参数模型', 'data', '```model', '现场可拖动滑块演示参数敏感性与排序翻转'],
  ['矢量图分步高亮', 'data', '```vector', '按 SVG 分组逐步聚焦并支持局部放大'],
  ['折线图与误差棒', 'data', '```plot (line)', '读取 CSV 自动绘制带 ±SD 误差棒的学习曲线'],
  ['分组柱状图', 'data', '```plot (bar)', '多组对照柱状图，点击图例可现场隐藏或恢复'],
  ['散点图', 'data', '```plot (scatter)', '展示精度与延迟等帕累托权衡关系'],
  ['消融实验表', 'data', '```ablation', '按列自动标出最优值（↑ 最大 / ↓ 最小）'],
]

const categories = [
  ['all', '全部'],
  ['structure', '结构页'],
  ['cards', '观点与卡片'],
  ['flow', '流程与叙事'],
  ['visual', '图文与视觉'],
  ['academic', '公式与学术'],
  ['data', '数据与图表'],
]

const swatches = [
  ['light', '松绿雅白', '#f6f5f0', '#0b6b58'],
  ['cobalt', '瑞士钴蓝', '#f6f8fc', '#1b4fd6'],
  ['paper', '典雅书卷', '#faf5ec', '#9c2f2b'],
  ['slate', '极简瑞士', '#f3f4f7', '#3949d4'],
  ['sage', '莫兰迪青', '#f2f5f1', '#275b45'],
  ['oxford', '学院藏青', '#f8f7f2', '#183a68'],
  ['dark', '曜石暖铜', '#0f1115', '#f5a973'],
  ['ocean', '深海极光', '#091826', '#5ee4d6'],
]

function placeholder(kind, src) {
  return `<span class="placeholder placeholder-${kind}"><em>${kind === 'video' ? 'VIDEO' : 'FIGURE'}</em><code>${escape(src)}</code></span>`
}

export function guide() {
  const sample = read('docs/layouts.md').trim()
  const deck = readDeck(`---
title: 学术报告题目
author: 报告人
subtitle: 一句话概括研究问题与核心发现
affiliation: 研究机构
event: RESEARCH SEMINAR
lang: zh-CN
---
${sample}`)
  const blocks = sample.split(/^---\s*$/m)
  if (blocks.length !== catalog.length || blocks.length !== deck.slides.length)
    throw Error('版式库范例与标题数量不一致')
  deck.chapters = ['研究问题', '研究方法', '主要结果', '讨论']
  deck.slides.forEach((s, i) => {
    s.chapter = deck.chapters[Math.floor((i * deck.chapters.length) / deck.slides.length)]
  })
  const counts = Object.fromEntries(
    categories.map(([key]) => [key, key === 'all' ? catalog.length : catalog.filter((c) => c[1] === key).length]),
  )
  return `${head('版式与主题库 · Research Slides')}
<link rel="stylesheet" href="lib/katex.min.css">
<link rel="stylesheet" href="theme.css">
<link rel="stylesheet" href="guide.css">
</head><body class="guide" data-theme="light">
<main>
<header class="intro">
  <div class="intro-top">
    <span class="kicker">RESEARCH SLIDES · TEMPLATE STUDIO</span>
    <nav class="quick-links">
      <a href="index.html">返回报告 ↗</a>
      <a href="features.html">交互演示 ↗</a>
      <a href="lab.html">进阶演示 ↗</a>
      <a href="versions.html">时长与排练 ↗</a>
      <a href="icons.html">科研图标 ↗</a>
    </nav>
  </div>
  <h1>版式与主题库</h1>
  <p>内置 <strong>${swatches.length} 套学术主题</strong> 与 <strong>${catalog.length} 个精选版式片段</strong>。切换上方主题即可实时预览全部版式的配色效果；点击卡片的「复制 Markdown」直接粘贴到 <code>slides.md</code> 的两页之间即可使用。</p>
</header>

<section class="studio-bar" aria-label="主题预览与分类筛选">
  <div class="studio-row">
    <span class="bar-label">实时预览主题</span>
    <div class="theme-pills" role="group" aria-label="切换预览主题">
      ${swatches
        .map(
          ([key, name, bg, accent], idx) =>
            `<button type="button" class="theme-pill" data-preview-theme="${key}" aria-pressed="${idx === 0 ? 'true' : 'false'}"><i style="--sw-bg:${bg};--sw-ac:${accent}"></i><span>${name}</span><small>${key}</small></button>`,
        )
        .join('')}
    </div>
    <button type="button" class="copy-theme" id="copyTheme">复制 theme: light</button>
  </div>
  <div class="studio-row">
    <span class="bar-label">按场景筛选</span>
    <div class="filter-pills" role="group" aria-label="筛选版式分类">
      ${categories
        .map(
          ([key, name], idx) =>
            `<button type="button" class="filter-pill" data-filter="${key}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${name} <span>${counts[key]}</span></button>`,
        )
        .join('')}
    </div>
  </div>
</section>

<div class="samples" id="stage" data-theme="light">
${deck.slides
  .map((slide, i) => {
    const [title, category, badge, hint] = catalog[i]
    const markup = renderSlide(deck, slide, i, false)
      .replace(/<video [\s\S]*?src="([^"]+)"><\/video>/g, (_, src) => placeholder('video', src))
      .replace(/<img [^>]*?src="([^"]+)"[^>]*>/g, (_, src) => placeholder('image', src))
    return `<article data-category="${category}">
  <div class="frame">${markup}</div>
  <div class="card-meta">
    <div class="caption">
      <div class="caption-title">
        <h2>${escape(title)}</h2>
        <span class="badge">${escape(badge)}</span>
      </div>
      <button type="button">复制 Markdown</button>
    </div>
    <p class="hint">${escape(hint)}</p>
    <details><summary>查看源码</summary><pre>${escape('---\n' + blocks[i].trim() + '\n')}</pre></details>
  </div>
</article>`
  })
  .join('')}
</div>
</main>
<script src="player.js"></script>
<script>
const stage = document.getElementById('stage')
const copyThemeBtn = document.getElementById('copyTheme')
let activeTheme = 'light'

for (const btn of document.querySelectorAll('[data-preview-theme]')) {
  btn.onclick = () => {
    activeTheme = btn.dataset.previewTheme
    stage.dataset.theme = activeTheme
    for (const other of document.querySelectorAll('[data-preview-theme]'))
      other.setAttribute('aria-pressed', String(other === btn))
    copyThemeBtn.textContent = '复制 theme: ' + activeTheme
  }
}

copyThemeBtn.onclick = async () => {
  const snippet = 'theme: ' + activeTheme
  try {
    await navigator.clipboard.writeText(snippet)
    copyThemeBtn.textContent = '已复制 ' + snippet
  } catch {
    copyThemeBtn.textContent = snippet
  }
  setTimeout(() => {
    copyThemeBtn.textContent = '复制 theme: ' + activeTheme
  }, 2000)
}

for (const btn of document.querySelectorAll('[data-filter]')) {
  btn.onclick = () => {
    const filter = btn.dataset.filter
    for (const other of document.querySelectorAll('[data-filter]'))
      other.setAttribute('aria-pressed', String(other === btn))
    for (const card of document.querySelectorAll('.samples article'))
      card.hidden = filter !== 'all' && card.dataset.category !== filter
  }
}

for (const card of document.querySelectorAll('.samples article')) {
  const button = card.querySelector('.caption button')
  const pre = card.querySelector('pre')
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent)
      button.textContent = '已复制 ✓'
    } catch {
      card.querySelector('details').open = true
      getSelection().selectAllChildren(pre)
      button.textContent = '请按 ⌘C 或 Ctrl+C'
    }
    setTimeout(() => (button.textContent = '复制 Markdown'), 2200)
  }
}
</script></body></html>`
}
