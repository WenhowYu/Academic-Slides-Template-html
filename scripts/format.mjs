import { parseFragment } from 'parse5'
import { escape } from './common.mjs'
import { portions, runCSS } from '../theme/runs.js'

// A slide stores typed overrides by language and semantic element, never CSS
// selectors supplied by a browser. Page numbering is absent from these keys.
const record = (v) => v && typeof v === 'object' && !Array.isArray(v)
const number = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
const checks = {
  text: { size: (v) => number(v, 8, 240), color: (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) },
  image: {
    x: (v) => number(v, -1600, 1600),
    y: (v) => number(v, -900, 900),
    scale: (v) => number(v, 5, 400),
  },
}
function cleanRuns(runs) {
  if (!Array.isArray(runs) || runs.length > 4096) throw Error('选区格式无效或过多')
  let last = 0
  return runs.map((run) => {
    if (!record(run) || !number(run.start, last, 1000000) || !number(run.end, run.start + 1, 1000000))
      throw Error('选区范围不正确')
    const { start, end, ...style } = run
    last = end
    if (!Object.keys(style).length) throw Error('选区缺少格式')
    for (const [name, v] of Object.entries(style)) {
      if (
        ['bold', 'italic', 'underline'].includes(name)
          ? v !== true
          : !Object.hasOwn(checks.text, name) || !checks.text[name](v)
      )
        throw Error('选区仅支持字号、颜色、粗体、斜体和下划线')
    }
    return { start, end, ...style }
  })
}
export function cleanStyle(kind, value) {
  const allowed = checks[kind]
  if (!allowed || !record(value)) throw Error('无效的排版设置')
  const runs = kind === 'text' && Object.hasOwn(value, 'runs') ? cleanRuns(value.runs) : []
  if (kind === 'text' && Object.hasOwn(value, 'runs')) {
    value = { ...value }
    delete value.runs
  }
  for (const [name, v] of Object.entries(value))
    if (!Object.hasOwn(allowed, name) || !allowed[name](v)) throw Error('请检查图片坐标、比例、字号或颜色')
  const result = Object.fromEntries(
    Object.keys(allowed)
      .filter((k) => Object.hasOwn(value, k) && !(kind === 'image' && value[k] === (k === 'scale' ? 100 : 0)))
      .map((k) => [k, value[k]]),
  )
  if (runs.length) result.runs = runs
  return result
}
const imageKey = (key) => /^(figure|background|copy[12]\.img\d+)$/.test(key)
export function parseFormat(raw) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw Error('@format 需要一行有效 JSON')
  }
  if (!record(data)) throw Error('@format 需要按语言组织的排版设置')
  for (const [lang, items] of Object.entries(data)) {
    if (!/^[a-z]{2}(?:-[a-zA-Z]{2,4})?$/.test(lang) || !record(items)) throw Error('@format 语言设置不正确')
    for (const [key, value] of Object.entries(items)) {
      if (!/^[a-z][a-z0-9.]{0,180}$/.test(key) || Object.hasOwn(Object.prototype, key))
        throw Error('无效的排版位置')
      items[key] = cleanStyle(imageKey(key) ? 'image' : 'text', value)
    }
  }
  return data
}
function css({ size, color, x = 0, y = 0, scale = 100 }, image) {
  if (image) return 'translate:' + x + 'px ' + y + 'px;scale:' + scale / 100 + ';transform-origin:center'
  return (size ? 'font-size:' + size + 'px;' : '') + (color ? 'color:' + color + ';' : '')
}
const blocks = new Set([
  'p',
  'li',
  'ol',
  'ul',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'strong',
  'em',
  'a',
  'del',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
])
const branches = new Set(['copy', 'label', 'title', 'caption', 'takeaway', 'source'])
const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value || ''
// The editor and both export paths walk the same HTML. Markers are emitted
// only in the local editor. In public output we only add concrete inline styles.
export function formatTree(tree, styles = {}, targets, validateKeys, visitField) {
  const offsets = new Map()
  function text(node, scope) {
    if (!scope) return node
    const from = offsets.get(scope) ?? 0,
      end = from + node.value.length
    offsets.set(scope, end)
    const runs = styles[scope]?.runs
    if (!runs?.length || !node.value.length) return node
    const parts = portions(runs, from, end)
    const html = parts
      .map((part) => {
        const value = node.value.slice(part.start - from, part.end - from)
        if (!value.isWellFormed()) throw Error('选区不能拆分同一个字符')
        const rule = runCSS(part)
        return rule ? '<span style="' + rule + '">' + escape(value) + '</span>' : escape(value)
      })
      .join('')
    // Keep a single flex item in labels and card layouts.
    return parseFragment(parts.length > 1 ? '<span>' + html + '</span>' : html).childNodes
  }
  const counts = new Map()
  const next = (prefix) => {
    counts.set(prefix, (counts.get(prefix) || 0) + 1)
    return prefix + counts.get(prefix)
  }
  function walk(el, scope = '') {
    const tag = el.tagName
    if (
      !tag ||
      ['script', 'style', 'svg', 'math', 'code', 'pre', 'aside', 'footer', 'nav', 'video', 'button'].includes(
        tag,
      )
    )
      return
    const cls = attr(el, 'class').split(/\s+/)
    if (
      cls.some((c) =>
        [
          'katex',
          'chart',
          'bib-list',
          'inline-cite',
          'plot',
          'scene3d',
          'vector',
          'ablation',
          'proof',
        ].includes(c),
      )
    )
      return
    let key
    if (cls.includes('copy')) scope = next('copy')
    else if (cls.includes('backdrop')) scope = 'background'
    else if (tag === 'figure') scope = 'figure'
    else if (tag === 'img' && attr(el, 'src')) {
      if (scope === 'background' || scope === 'figure') key = scope
      else if (scope.startsWith('copy')) key = next(scope.split('.')[0] + '.img')
    } else if (tag === 'h1') key = 'title'
    else if (cls.includes('eyebrow')) key = 'label'
    else if (tag === 'figcaption' || cls.includes('asset-caption')) key = 'caption'
    else if (cls.includes('takeaway')) key = 'takeaway'
    else if (cls.includes('source')) key = 'source'
    else if (blocks.has(tag) && branches.has(scope.split('.')[0].replace(/\d+$/, '')))
      key = next(scope + '.' + tag)
    if (targets && scope && attr(el, 'data-edit-id')) {
      const start = offsets.get(scope) ?? 0
      el.attrs.push({ name: 'data-offset', value: String(start) })
      visitField?.(scope, attr(el, 'data-edit-id'), start)
    }
    if (key) {
      const image = tag === 'img'
      if (targets) {
        targets[key] = image ? 'image' : 'text'
        el.attrs.push({ name: 'data-format', value: key })
      }
      const rule = styles[key]
      if (rule && (image || rule.size || rule.color)) {
        const declaration = css(rule, image)
        const inline = el.attrs.find((a) => a.name === 'style')
        if (inline) inline.value += ';' + declaration
        else el.attrs.push({ name: 'style', value: declaration })
      }
      scope = key
    }
    if (el.childNodes)
      el.childNodes = el.childNodes.flatMap((child) => {
        if (child.nodeName === '#text') return text(child, scope)
        walk(child, scope)
        return child
      })
  }
  for (const child of tree.childNodes) walk(child)
  for (const key of validateKeys ?? []) {
    const runs = styles[key]?.runs
    if (runs?.length && runs.at(-1).end > (offsets.get(key) ?? 0)) throw Error('选区超出文字范围，请重新选择')
  }
  return tree
}
