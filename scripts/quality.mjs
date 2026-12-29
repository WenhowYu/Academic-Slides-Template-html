import { writeFileSync, mkdirSync } from 'node:fs'
import { escape } from './common.mjs'
import { reportPage } from './media.mjs'

// Runs in the local browser after every fragment is revealed. Only aggregated
// measures are returned, so private notes never appear in the report.
export function measurePage() {
  const slide = document.querySelector('.slides .sheet.present')
  const body = slide.querySelector('.body')
  const notes = slide.querySelector('.notes')?.textContent.trim() || ''
  const clone = body.cloneNode(true)
  clone.querySelectorAll('style,script,svg,.katex-mathml,button,canvas').forEach((node) => node.remove())
  const text = clone.textContent
  function units(s) {
    const han = s.match(/\p{Script=Han}/gu)?.length || 0
    const words = s.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g)?.length || 0
    return { han, words }
  }
  const { han, words } = units(text)
  const spoken = units(
    notes ||
      [slide.querySelector('h1').textContent, text, slide.querySelector('.takeaway')?.textContent].join(' '),
  )
  const seconds = Math.ceil((spoken.han / 250 + spoken.words / 135) * 60)
  const warnings = []
  if (han + 1.9 * words > 160) warnings.push('正文较密，考虑拆页')
  let minSize = Infinity,
    minContrast = Infinity,
    unknown = false
  const rgb = (value) => {
    if (!/^rgba?\(/.test(value)) return null
    const [r, g, b, a = 1] = value.match(/[\d.]+/g).map(Number)
    return [r, g, b, a]
  }
  function luminance(c) {
    const [r, g, b] = c
      .map((n) => n / 255)
      .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const pictures = [...slide.querySelectorAll('.paper img')]
    .filter((el) => el.getClientRects().length)
    .map((el) => el.getBoundingClientRect())
  const crosses = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2
  if (pictures.some((r, i) => pictures.slice(0, i).some((other) => crosses(r, other))))
    warnings.push('图片可能互相遮挡')
  const range = document.createRange()
  const iter = document.createTreeWalker(slide.querySelector('.paper'), NodeFilter.SHOW_TEXT)
  for (let node = iter.nextNode(); node; node = iter.nextNode()) {
    if (!node.data.trim()) continue
    const el = node.parentElement
    if (pictures.length && !el.closest('style,script,svg,.katex-mathml')) {
      range.selectNodeContents(node)
      if ([...range.getClientRects()].some((r) => pictures.some((pic) => crosses(r, pic))))
        warnings.push('图片可能与文字重叠')
    }
    if (
      el.closest(
        'style,script,svg,footer,.source,.katex,.eyebrow,nav,button,.inline-cite,figcaption,.asset-caption,.space-controls',
      )
    )
      continue
    if (!el.getClientRects().length) continue
    const style = getComputedStyle(el),
      size = parseFloat(style.fontSize)
    if (el.closest('.body,.takeaway')) minSize = Math.min(minSize, size)
    let fg = rgb(style.color),
      bg
    for (let ancestor = el; ancestor; ancestor = ancestor.parentElement) {
      const css = getComputedStyle(ancestor)
      if (css.backgroundImage !== 'none' || Number(css.opacity) !== 1 || slide.querySelector('.backdrop')) {
        bg = null
        break
      }
      const fill = rgb(css.backgroundColor)
      if (fill && fill[3] === 1) {
        bg = fill
        break
      }
      if (fill && fill[3] > 0) {
        bg = null
        break
      }
      if (ancestor === slide) break
    }
    if (!fg || fg[3] !== 1 || !bg) {
      unknown = true
      continue
    }
    const a = luminance(fg) + 0.05,
      b = luminance(bg) + 0.05
    const contrast = Math.max(a, b) / Math.min(a, b)
    minContrast = Math.min(minContrast, contrast)
    if (contrast < (size >= 24 ? 3 : 4.5)) warnings.push('文字对比度偏低')
  }
  if (minSize < 24) warnings.push('正文字号低于 24 px')
  let density = Infinity
  for (const img of slide.querySelectorAll('.paper img,.backdrop img')) {
    if (/\.svg($|[?#])|^data:image\/svg/i.test(img.getAttribute('src')) || !img.naturalWidth) continue
    const scale = Number(img.style.scale) || 1
    const width = img.clientWidth * scale,
      height = img.clientHeight * scale
    if (!width || !height) continue
    const ratio =
      getComputedStyle(img).objectFit === 'contain'
        ? Math.max(img.naturalWidth / width, img.naturalHeight / height)
        : Math.min(img.naturalWidth / width, img.naturalHeight / height)
    density = Math.min(ratio, density)
    if (ratio < 1) warnings.push('位图可能放大失真')
  }
  const round = (n) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : null)
  return {
    han,
    words,
    seconds,
    basis: notes ? '讲稿' : '页面',
    minSize: round(minSize),
    contrast: round(minContrast),
    unknown,
    density: round(density),
    warnings: [...new Set(warnings)],
  }
}

export function writeQuality(rows) {
  const count = rows.filter((r) => r.warnings.length).length
  const problems = rows.filter((r) => r.errors.length).length
  const totals = new Map()
  const details = rows
    .map((row) => {
      const {
        slug,
        url,
        n,
        title,
        plan,
        seconds,
        basis,
        han,
        words,
        minSize,
        contrast,
        unknown,
        density,
        warnings,
        errors,
      } = row
      if (!totals.has(slug)) totals.set(slug, { target: row.target, estimated: 0 })
      if (!row.appendix) totals.get(slug).estimated += seconds
      const messages = [...errors, ...warnings]
      return `<tr><td><a href="${url}">${escape(slug)} · ${n} ↗</a><small>${escape(title)}</small></td><td>${han} 字 · ${words} 词<small>${minSize === null ? '—' : minSize + ' px'}</small></td><td>${contrast === null ? '—' : contrast + ' : 1'}${unknown ? ' *' : ''}<small>位图 ${density === null ? '—' : density + '×'}</small></td><td>${seconds} s / ${plan ? plan + ' s' : '—'}<small>按${basis}估算</small></td><td class="${messages.length ? 'warn' : ''}">${escape(messages.join(' · ') || '未发现异常')}</td></tr>`
    })
    .join('')
  const summary = [...totals]
    .map(([name, s]) => escape(name) + '　' + s.estimated + ' s / ' + (s.target ? s.target + ' s' : '—'))
    .join('　　 ')
  const html = reportPage(
    '演讲质量检查',
    '共 ' +
      rows.length +
      ' 页，' +
      problems +
      ' 页有错误，' +
      count +
      ' 页有建议。上次检查时间 ' +
      new Date().toLocaleString('zh-CN') +
      '。改稿后运行 npm run check 更新。',
    `<p>${summary}</p><table><thead><tr><th>版本与页码</th><th>正文量与最小字号</th><th>对比度与像素比</th><th>估时 / 计划</th><th>建议</th></tr></thead><tbody>${details}</tbody></table><footer>每分钟按 250 个汉字或 135 个英文词估算。按页面估算只反映朗读可见文字的时间。* 表示部分背景需要人工判断。实际时长请以排练为准。</footer>`,
  )
  mkdirSync('exports', { recursive: true })
  writeFileSync('exports/quality.json', JSON.stringify(rows, null, 2))
  writeFileSync('dist/quality.html', html)
  console.log('dist/quality.html · ' + problems + ' 页有错误，' + count + ' 页有建议')
}
