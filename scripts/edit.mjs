import { difference, spliceRuns, sameRuns } from '../theme/runs.js'
// The client sends field IDs, plain text and typed layout values. Only the compiler chooses files,
// source spans and language branches. Never accept paths or raw page HTML.
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseFragment, serialize } from 'parse5'
import { createTracker, patch } from './edit-fields.mjs'
import { loadVersions, read, resources } from './files.mjs'
import { loadMedia } from './media.mjs'
import { renderDeck, renderBare } from './render.mjs'
import { cleanStyle, formatTree } from './format.mjs'

function checkFile(file) {
  if (file !== 'slides.md' && !/^sections\/[\w-]+\.md$/.test(file)) throw Error('该文件不能在网页中编辑')
  if (!lstatSync(file).isFile() || realpathSync(file) !== resolve(file))
    throw Error('暂不支持编辑符号链接 ' + file)
}
function conflict() {
  const error = Error('磁盘上的稿件已改变。当前改动仍在这里，请复制改动后重新载入。')
  error.status = 409
  throw error
}
function session(preview) {
  const files = new Map(),
    catalog = loadMedia()
  const decks = loadVersions(catalog, (file) => {
    if (!files.has(file)) {
      checkFile(file)
      files.set(file, read(file))
    }
    return files.get(file)
  })
  const revision = createHash('sha256')
    .update(JSON.stringify([...files]))
    .digest('hex')
  const track = createTracker('RsEdit' + revision.slice(0, 12) + 'X')
  const masked = new Map([...files].map(([file, raw]) => [file, track.mask(file, raw)]))
  const probes = loadVersions(catalog, (file) => masked.get(file))
  const idx = decks.findIndex((d) => d.preview === (preview || 'index.html'))
  if (idx < 0) throw Error('未找到指定的主稿版本，请从入口页重新打开')
  const deck = decks[idx]
  const exposed = new Set()
  const targets = []
  const pages = deck.slides.map((page, i) => {
    targets[i] = Object.create(null)
    return {
      id: page.id || String(i + 1),
      appendix: page.appendix,
      source: page.where,
      styles: page.format?.[deck.meta.lang] ?? {},
      html: track.slide(deck, probes[idx], i, null, exposed, targets[i]),
    }
  })
  const fields = {}
  for (const id of exposed) {
    const { value, label, ranges, lang } = track.fields.get(id)
    fields[id] = { value, label, lang, file: ranges[0].file, count: ranges.length }
  }
  const model = {
    preview: deck.preview,
    revision,
    title: deck.meta.title,
    theme: deck.meta.theme || 'light',
    accent: deck.meta.accent || '',
    versions: decks.map((d) => ({ preview: d.preview, lang: d.meta.lang, minutes: d.minutes })),
    fields,
    pages,
  }
  return { model, decks, files, catalog, probes, track, exposed, deck, targets }
}
export function editModel(preview) {
  return session(preview).model
}
function replaceFile(file, value) {
  const temp = join(dirname(file), '.edit-' + randomBytes(10).toString('hex') + '.tmp')
  try {
    writeFileSync(temp, value, { flag: 'wx', mode: lstatSync(file).mode & 0o777 })
    renameSync(temp, file)
  } finally {
    rmSync(temp, { force: true })
  }
}
function backup(files) {
  const root = '.slide-history'
  if (!existsSync(root)) mkdirSync(root, { mode: 0o700 })
  if (!lstatSync(root).isDirectory()) throw Error('请检查 .slide-history 目录')
  if (!existsSync(join(root, '.gitignore'))) writeFileSync(join(root, '.gitignore'), '*\n', { flag: 'wx' })
  const dir = join(
    root,
    new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomBytes(3).toString('hex'),
  )
  mkdirSync(dir, { mode: 0o700 })
  for (const [file, raw] of files) {
    const dest = join(dir, file)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, raw, { mode: 0o600, flag: 'wx' })
  }
  return dir
}
// A shared variable may also appear on pages hidden by the selected
// duration or in another language. Move their existing marks with the text,
// without copying the current language's styling into those pages.
function rebaseOtherViews({ deck, decks, track, probes }, pending, replacements) {
  const seen = new Set(deck.slides.map((p) => deck.meta.lang + '|' + p.where))
  for (const [d, view] of decks.entries()) {
    const lang = view.meta.lang
    for (const [i, page] of view.slides.entries()) {
      const { where, format } = page,
        slot = lang + '|' + where
      if (seen.has(slot) || !format?.[lang] || !Object.values(format[lang]).some((x) => x.runs)) continue
      seen.add(slot)
      const moved = []
      track.slide(view, probes[d], i, null, new Set(), Object.create(null), (key, id, base) => {
        if (!format[lang][key]?.runs || !replacements.has(id)) return
        const { start, end, length } = difference(track.fields.get(id).value, replacements.get(id))
        moved.push({ key, from: base + start, to: base + end, length })
      })
      if (!moved.length) continue
      const layout = pending.get(where) ?? structuredClone(format)
      const items = layout[lang]
      for (const { key, from, to, length } of moved.reverse()) {
        const item = items[key]
        if (!item?.runs) continue
        const next = spliceRuns(item.runs, from, to, length)
        if (sameRuns(item.runs, next)) continue
        if (next.length) item.runs = next
        else delete item.runs
        if (!Object.keys(item).length) delete items[key]
        pending.set(where, layout)
      }
      if (!Object.keys(items).length) delete layout[lang]
    }
  }
}

// The client identifies a visible page and slot. The location of @format
// comes from the original source scan, including for @include and @min.
function formatEdits(state, formats, edits, replacements) {
  const { deck, track, targets } = state
  const lang = deck.meta.lang,
    pending = new Map()
  let count = 0
  const record = (v) => v && typeof v === 'object' && !Array.isArray(v)
  if (!record(formats)) throw Error('无效的排版设置')
  for (const [index, items] of Object.entries(formats)) {
    const page = deck.slides[index]
    if (!/^(0|[1-9]\d*)$/.test(index) || !page || !record(items)) throw Error('无效的页面')
    const { where } = page
    const place = track.positions.get(where)
    if (!place) throw Error('无法定位页面 ' + where)
    const layout = pending.get(where) ?? structuredClone(page.format ?? {})
    const current = layout[lang] ?? {}
    for (const [key, value] of Object.entries(items)) {
      const kind = targets[index][key]
      if (!kind) throw Error('此处无法调整排版')
      const style = cleanStyle(kind, value)
      if (JSON.stringify(current[key] ?? {}) === JSON.stringify(style)) continue
      if (Object.keys(style).length) current[key] = style
      else delete current[key]
      count++
      pending.set(where, layout)
    }
    if (Object.keys(current).length) layout[lang] = current
    else delete layout[lang]
  }
  if (replacements.size) rebaseOtherViews(state, pending, replacements)
  for (const [where, layout] of pending) {
    const location = track.positions.get(where)
    const { file, newline } = location
    const text = Object.keys(layout).length ? '@format ' + JSON.stringify(layout) + newline : ''
    if (!edits.has(file)) edits.set(file, [])
    edits.get(file).push({ ...location, text })
  }
  return count
}

export function saveEdits(payload, rebuild) {
  const { preview, revision, changes = {}, formats = {} } = payload ?? {}
  if (!preview || !changes || Array.isArray(changes) || typeof changes !== 'object')
    throw Error('请提交需要保存的文字')
  const state = session(preview)
  if (revision !== state.model.revision) conflict()
  const { decks, probes, catalog, track, files, exposed } = state
  const replacements = new Map(),
    edits = new Map()
  for (const [id, text] of Object.entries(changes)) {
    if (!exposed.has(id)) throw Error('这个位置不支持编辑')
    const field = track.fields.get(id)
    if (typeof text !== 'string' || !text.trim() || text.length > 16000 || /[\u0000-\u001f\u007f]/.test(text))
      throw Error(field.label + ' 需要一行非空文字')
    const value = text.trim()
    if (value === field.value) continue
    if (/<\s*\/?[a-z!][^>]*>|\{\{|\[\[|\]\]|\|\||:icon\[|\[@/i.test(value))
      throw Error('微调模式只支持普通文字，特殊标记请在源稿中修改')
    replacements.set(id, value)
    for (const range of field.ranges) {
      if (!edits.has(range.file)) edits.set(range.file, [])
      edits.get(range.file).push({ ...range, text: range.yaml ? JSON.stringify(value) : value })
    }
  }
  const formatCount = formatEdits(state, formats, edits, replacements)
  if (!edits.size) throw Error('没有待保存的修改')
  const pending = new Map([...edits].map(([file, ops]) => [file, patch(files.get(file), ops)]))
  // Check every output, including versions not on the screen. A text edit
  // must not introduce a link, slide split, executable markup or layout change.
  const projected = loadVersions(catalog, (file) => pending.get(file) ?? files.get(file))
  if (projected.length !== decks.length) throw Error('修改会改变报告版本，请检查文字')
  for (const [index, next] of projected.entries()) {
    const prev = decks[index]
    if (prev.slides.length !== next.slides.length) throw Error('修改会改变页数，请检查文字')
    for (const [i, page] of next.slides.entries()) {
      const expected = track.slide(prev, probes[index], i, replacements)
      const rendered = serialize(parseFragment(renderBare(next, page, i)))
      if (prev === state.deck && Object.hasOwn(formats, i))
        formatTree(parseFragment(rendered), page.format?.[next.meta.lang], null, Object.keys(formats[i]))
      if (expected !== rendered)
        throw Error(page.where + ' · 修改会影响 Markdown 格式或其他内容，请只改文字，保留原有结构')
    }
    resources(renderDeck(next), next)
  }
  for (const [file, raw] of files) {
    checkFile(file)
    if (read(file) !== raw) conflict()
  }
  const dir = backup([...pending.keys()].map((file) => [file, files.get(file)]))
  const written = []
  try {
    for (const [file, value] of pending) {
      checkFile(file)
      if (read(file) !== files.get(file)) conflict()
      replaceFile(file, value)
      written.push(file)
    }
    rebuild()
    return { model: editModel(preview), backup: dir, count: replacements.size + formatCount }
  } catch (error) {
    for (const file of written.reverse())
      if (read(file) === pending.get(file)) replaceFile(file, files.get(file))
    if (written.length)
      try {
        rebuild()
      } catch {}
    throw error
  }
}
