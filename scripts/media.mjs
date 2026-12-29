import { existsSync, readFileSync, statSync, realpathSync, readdirSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { parse } from 'yaml'
import { escape } from './common.mjs'
const types = {
  image: ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif'],
  video: ['.mp4', '.webm'],
  table: ['.csv'],
  plot: ['.csv'],
  vector: ['.svg'],
  scene3d: ['.obj', '.csv'],
}
function validate(path, type) {
  if (typeof path !== 'string' || !types[type]?.includes(extname(path).toLowerCase()))
    throw Error('请核对类型及文件扩展名 ' + type + ' · ' + path)
  if (!existsSync(path) || !statSync(path).isFile()) throw Error('找不到素材 ' + path)
  if (
    !['assets', 'docs/examples'].some(
      (root) => path.startsWith(root + '/') && realpathSync(path).startsWith(resolve(root) + sep),
    )
  )
    throw Error('素材应保存在 assets/ ' + path)
}
export function loadMedia(file = 'media.yml') {
  const items = existsSync(file) ? (parse(readFileSync(file, 'utf8')) ?? {}) : {}
  if (typeof items !== 'object' || Array.isArray(items)) throw Error(file + ' 需要键值表')
  for (const [key, item] of Object.entries(items)) {
    try {
      if (!/^[a-zA-Z][\w-]*$/.test(key) || !item || typeof item.caption !== 'string' || !item.caption.trim())
        throw Error('请填写图表键及 caption')
      validate(item.src, item.type)
      if (item.type === 'video') validate(item.poster, 'image')
      if (item.type === 'scene3d' && item.options?.cloud) validate(item.options.cloud, 'table')
      if (item.type === 'scene3d' && item.options?.trajectory) validate(item.options.trajectory, 'table')
      if (['image', 'video'].includes(item.type) && !item.src.startsWith('assets/'))
        throw Error('图片和视频请放进 assets/')
    } catch (error) {
      throw Error(file + ' · ' + key + ' · ' + error.message)
    }
  }
  return items
}
export function attachAsset(page, items, lang) {
  const key = page.asset
  if (!Object.hasOwn(items, key)) throw Error('media.yml 中没有素材 ' + key)
  if (page.image || page.video) throw Error('@asset 与 @image 或 @video 不可并用')
  const item = items[key],
    en = lang.startsWith('en')
  if (['image', 'video'].includes(item.type)) {
    page.image = item.poster || item.src
    if (item.type === 'video') page.video = item.src
  }
  page.material = item
  page.caption ??= (en && item.en) || item.caption
  page.alt ??= page.caption
  page.credit ??= (en && item.creditEn) || item.credit
  page.cite = [page.cite, item.cite].filter(Boolean).join(' ')
}
export function numberAssets(slides, lang) {
  const labels = new Map(),
    counts = { figure: 0, video: 0, table: 0 }
  for (const [i, page] of slides.entries()) {
    if (!page.asset) continue
    const kind = ['table', 'video'].includes(page.material.type) ? page.material.type : 'figure'
    const noun = lang.startsWith('en')
      ? { figure: 'Fig.', table: 'Table', video: 'Video' }
      : { figure: '图', table: '表', video: '视频' }
    if (!labels.has(page.asset))
      labels.set(page.asset, { name: noun[kind] + ' ' + ++counts[kind], target: page.id || i + 1 })
    page.caption = labels.get(page.asset).name + '　' + page.caption
  }
  for (const page of slides) {
    function expand(text) {
      return text.replace(/`[^`]*`|\[\[ref:([\w-]+)\]\]/g, (full, key) => {
        if (!key) return full
        if (!labels.has(key)) throw Error(page.where + ' · 本版本未展示素材 ' + key)
        const { name, target } = labels.get(key)
        return '[' + name + '](#' + target + ')'
      })
    }
    for (const field of ['title', 'takeaway', 'credit', 'caption'])
      if (page[field]) page[field] = expand(page[field])
    page.columns = page.columns.map((text) =>
      text
        .split(/(^ {0,3}`{3,}[^\n]*\n[\s\S]*?^ {0,3}`{3,}\s*$)/gm)
        .map((s, i) => (i % 2 ? s : expand(s)))
        .join(''),
    )
  }
}
export function reportPage(title, intro, content) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escape(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="theme.css"><link rel="stylesheet" href="planner.css"></head>
 <body class="planner" data-theme="light"><main>
 <nav><span>RESEARCH SLIDES　/　05</span><a href="versions.html">时长与排练 ↗</a></nav><h1>${escape(title)}</h1><p>${intro}</p>
 <input id="find" placeholder="筛选标题、文件或版本" aria-label="筛选">
 <div class="audit">${content}</div>
 </main><script>document.getElementById('find').oninput=e=>{for(const row of document.querySelectorAll('.audit tr:has(td)'))row.hidden=!row.textContent.toLowerCase().includes(e.target.value.toLowerCase())}</script></body></html>`
}
export function mediaPage(catalog, decks, files, example = false) {
  const known = new Set()
  const rows = Object.entries(catalog).map(([id, item]) => {
    const paths = [item.src, item.poster, item.options?.cloud, item.options?.trajectory].filter(Boolean)
    paths.forEach((path) => known.add(path))
    const uses = decks.flatMap((d) =>
      d.slides.flatMap((p, i) =>
        p.asset === id ? [`<a href="${d.preview}#${p.id || i + 1}">${escape(d.slug)} · ${i + 1} ↗</a>`] : [],
      ),
    )
    return `<tr><td>${escape(id)}<small>${escape(item.type)}</small></td><td>${escape(item.caption)}<small>${paths.map(escape).join('<br>')}</small></td><td>${escape([item.credit, item.cite].filter(Boolean).join(' · ') || '未填来源')}</td><td>${uses.join('　') || '未在主稿使用'}</td></tr>`
  })
  const loose =
    !example && existsSync('assets')
      ? readdirSync('assets', { recursive: true })
          .map((p) => 'assets/' + p)
          .filter((p) => !p.includes('/.') && statSync(p).isFile() && !known.has(p))
      : []
  for (const path of loose)
    rows.push(
      `<tr><td>未登记</td><td>${escape(path)}</td><td>—</td><td>${files.has(path) ? '直接引用' : '请核对源稿'}</td></tr>`,
    )
  return reportPage(
    example ? '演示稿素材' : '论文素材',
    example
      ? '合成数据，仅用于演示。<a href="lab.html">打开演示 ↗</a>'
      : '维护根目录的 media.yml。编号随各版本首次出现顺序生成。<a href="lab-media.html">查看示例清单 ↗</a>',
    `<table><thead><tr><th>素材键</th><th>名称与文件</th><th>来源</th><th>使用位置</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="4">主稿还没有登记素材。<a href="lab.html">查看图表、公式和三维模型演示 ↗</a></td></tr>'}</tbody></table>`,
  )
}
