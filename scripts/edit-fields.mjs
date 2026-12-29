import { parseDocument, isScalar } from 'yaml'
import { bilingualPattern } from './source.mjs'
import { parseFragment, serialize } from 'parse5'
import { renderBare } from './render.mjs'
import { formatTree } from './format.mjs'
import { escape } from './common.mjs'

// Render a second copy with opaque words in place of candidate text. A slot
// is exposed only when replacing those words reproduces the real text node.
// This avoids reverse-engineering Markdown from HTML or searching by value.
const metadata = {
  title: '报告题目',
  subtitle: '副标题',
  author: '报告人',
  affiliation: '机构',
  event: '活动',
  date: '日期',
}
const directives = { label: '页眉', chapter: '章节名', takeaway: '页尾提示', caption: '图注', credit: '来源' }
const splitInline =
  /`+[^`]*`+|\$[^$]+\$|\{\{[^{}]+\}\}|\[\[ref:[\w-]+\]\]|\[@[^\]]+\]|!\[[^\]]*\]\([^)]*\)|:icon\[[\w-]+\]|\]\((?:[^()]|\([^)]*\))*\)|<[^>]+>|https?:\/\/[^\s]+|\\.|[*_~]+|[\[\]|]/g
const labels = { zh: '中文', en: '英文', shared: '共用' }
const delimiter = /^---\s*$/u
const metaDelimiter = /^---[ \t]*\r?$/gm
const fieldLabel = (kind, lang) => kind + ' · ' + (labels[lang] || lang)
export function createTracker(prefix) {
  const positions = new Map()
  const fields = new Map(),
    chapterIds = new Map()
  const token = (id) => prefix + id + 'Z'
  const matches = new RegExp(prefix + '(\\d+)Z', 'g')
  function mask(file, source) {
    const edits = []
    function field(start, end, value, kind, lang = 'shared', yaml = false, chapterGroup = null) {
      const label = fieldLabel(kind, lang)
      let id = chapterGroup && chapterIds.get(chapterGroup)
      if (!id) {
        id = String(fields.size + 1)
        fields.set(id, { id, value, label, lang, ranges: [] })
        if (chapterGroup) chapterIds.set(chapterGroup, id)
      }
      const range = { file, start, end, yaml }
      fields.get(id).ranges.push(range)
      edits.push({ ...range, text: yaml ? JSON.stringify(token(id)) : token(id) })
    }
    let start = 0
    if (file === 'slides.md') {
      const offset = source.match(/^\s*/u)[0].length
      const raw = source.slice(offset)
      const [opening, closing] = Array.from(raw.matchAll(metaDelimiter))
      if (!opening || !closing) throw Error('主稿元数据没有结束标记')
      const base = offset + opening[0].length + 1
      start = offset + closing.index + closing[0].length + 1
      const doc = parseDocument(source.slice(base, offset + closing.index))
      function scalar(path, key, lang) {
        const node = doc.getIn(path, true)
        if (!isScalar(node) || typeof node.value !== 'string' || !node.range || !node.value.trim()) return
        const [from, to] = node.range
        if (/[\r\n]/.test(source.slice(base + from, base + to))) return
        field(base + from, base + to, node.value, metadata[key], lang, true)
      }
      const langs = doc.get('languages')?.toJSON?.() ?? [doc.get('lang') || 'zh-CN']
      for (const key of Object.keys(metadata)) {
        const baseLangs = langs.filter((lang) => !doc.hasIn(['translations', lang, key]))
        if (baseLangs.length) scalar([key], key, baseLangs.length === 1 ? baseLangs[0].slice(0, 2) : 'shared')
        for (const lang of langs) scalar(['translations', lang, key], key, lang.slice(0, 2))
      }
    }
    let fence = '',
      math = false,
      notes = false,
      header = true,
      chapter = '',
      language = 'shared'
    function segment(text, pos, kind, lang) {
      const literal = (a, b) => {
        const raw = text.slice(a, b),
          value = raw.trim()
        if (!value || /^([*=_~:/\\+|·　 -]+)$/.test(value)) return
        const index = pos + a + raw.indexOf(value)
        const group = chapter ? JSON.stringify([chapter, index - lineStart, lang, value]) : null
        field(index, index + value.length, value, kind, lang, false, group)
      }
      let left = 0
      for (const marker of text.matchAll(splitInline)) {
        literal(left, marker.index)
        left = marker.index + marker[0].length
      }
      literal(left, text.length)
    }
    // Keep original byte-equivalent line endings and BOM when inserting a
    // page directive. Match the compiler's segment counter, including drafts.
    let part = 1,
      place
    const newline = source.match(/\r\n?|\n/)?.[0] || '\n'
    let lineStart
    for (const row of source.slice(start).matchAll(/[^\r\n]+/g)) {
      let line = row[0]
      lineStart = start + row.index
      if (lineStart === 0 && line.startsWith('\uFEFF')) line = line.slice(1)
      chapter = ''
      const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)
      if (fence) {
        if (line.trim().startsWith(fence) && /^(`+|~+)$/.test(line.trim())) fence = ''
        continue
      }
      if (mark) {
        fence = mark[1]
        continue
      }
      if (delimiter.test(line)) {
        part++
        place = null
        notes = false
        math = false
        header = true
        language = 'shared'
        continue
      }
      if (line.trim() === '$$') {
        math = !math
        continue
      }
      if (math || !line.trim() || line.trim() === '+++') continue
      if (line.trimEnd() === '>>>') {
        notes = true
        header = false
        continue
      }
      let kind = notes ? '讲稿' : '正文'
      if (header && !place) {
        const from = lineStart + row[0].length - line.trimStart().length
        place = { file, start: from, end: from, newline }
        positions.set(file + ' 第 ' + part + ' 段', place)
      }
      if (header && line.startsWith('@')) {
        const directive = /^@(\S+)\s*(.*)$/.exec(line)
        if (!directive) continue
        const [, key, value] = directive
        if (key === 'format') {
          const end = lineStart + row[0].length
          place.start = lineStart + row[0].length - line.length
          place.end = end + (source.startsWith(newline, end) ? newline.length : 0)
        }
        if (key === 'lang') language = value.trim().slice(0, 2)
        if (!Object.hasOwn(directives, key)) continue
        kind = directives[key]
        if (key === 'chapter') chapter = value
        line = value
      } else {
        header = false
        if (/^(?: {4}|\t| {0,3}\[[^\]]+\]:|[|:\s-]+$)/.test(line)) continue
        if (!notes) {
          if (/^#\s/.test(line)) kind = '标题'
          else if (/^#{2,6}\s/.test(line)) kind = '小标题'
          else if (/^\s*\|/.test(line)) kind = '表格'
          else if (/^\s*(?:[-*+]|\d+\.)\s/.test(line)) kind = '列表'
        }
        line = line.replace(/^\s*(?:>\s*)?(?:(?:#{1,6}|[-*+]|\d+[.)])\s+)?/, '')
      }
      const pos = lineStart + row[0].length - line.length
      let left = 0
      for (const match of line.matchAll(bilingualPattern)) {
        segment(line.slice(left, match.index), pos + left, kind, language)
        if (match[1] !== undefined) {
          segment(match[1], pos + match.index + 2, kind, 'zh')
          segment(match[2], pos + match.index + 4 + match[1].length, kind, 'en')
        }
        left = match.index + match[0].length
      }
      segment(line.slice(left), pos + left, kind, language)
    }
    return patch(source, edits)
  }
  function slide(deck, probe, i, changes = null, exposed = new Set(), targets, visitField) {
    const actual = parseFragment(renderBare(deck, deck.slides[i], i))
    const marked = parseFragment(renderBare(probe, probe.slides[i], i))
    const values = (text, updated) =>
      text.replace(matches, (full, id) => {
        const f = fields.get(id)
        return f ? (updated && changes?.has(id) ? changes.get(id) : f.value) : full
      })
    function map(a, b) {
      if (!b || a.nodeName !== b.nodeName) return
      if (a.nodeName === '#text') {
        const raw = b.value
        if (!raw.includes(prefix) || values(raw, false) !== a.value) return
        if (changes) {
          a.value = values(raw, true)
          return
        }
        const spans = escape(raw).replace(matches, (full, id) => {
          if (!fields.has(id)) return full
          exposed.add(id)
          return '<span data-edit-id="' + id + '">' + escape(fields.get(id).value) + '</span>'
        })
        return parseFragment(spans).childNodes
      }
      if (['svg', 'script', 'style', 'code', 'pre', 'math', 'textarea'].includes(a.tagName)) return
      if (changes)
        for (const attr of a.attrs ?? []) {
          const shadow = b.attrs?.find((p) => p.name === attr.name)
          if (
            shadow &&
            ['alt', 'aria-label'].includes(attr.name) &&
            values(shadow.value, false) === attr.value
          )
            attr.value = values(shadow.value, true)
        }
      if (!a.childNodes || a.childNodes.length !== b.childNodes?.length) return
      a.childNodes = a.childNodes.flatMap((node, n) => map(node, b.childNodes[n]) || node)
    }
    map(actual, marked)
    if (targets) formatTree(actual, {}, targets, null, visitField)
    return serialize(actual)
  }
  return { fields, mask, slide, positions }
}
export function patch(source, edits) {
  let cursor = 0
  const chunks = []
  for (const edit of [...edits].sort((a, b) => a.start - b.start)) {
    if (edit.start < cursor) throw Error('文字位置冲突，请刷新编辑器')
    chunks.push(source.slice(cursor, edit.start), edit.text)
    cursor = edit.end
  }
  return chunks.join('') + source.slice(cursor)
}
