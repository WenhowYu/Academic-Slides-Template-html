import { parseFormat } from './format.mjs'
import { parse } from 'yaml'
import { paginate, referenceIndex } from './references.mjs'
import { attachAsset, numberAssets } from './media.mjs'
import { durations, includesPage, budget } from './timing.mjs'
export const themes = ['light', 'cobalt', 'paper', 'slate', 'sage', 'oxford', 'dark', 'ocean']

export const layouts = [
  'references',
  'cover',
  'chapter',
  'split',
  'compare',
  'rows',
  'focus',
  'wide',
  'closing',
  'plain',
  'metrics',
  'cards',
  'timeline',
  'quote',
  'theorem',
  'highlight',
  'gallery',
]
const flags = new Set(['steps', 'appendix', 'draft', 'outline', 'optional'])
const fields = new Set([
  ...flags,
  'takeaway',
  'layout',
  'chapter',
  'label',
  'image',
  'video',
  'alt',
  'caption',
  'credit',
  'cite',
  'class',
  'theme',
  'position',
  'format',
  'id',
  'min',
  'only',
  'weight',
  'time',
  'lang',
  'tags',
  'asset',
])

// A separator inside a fenced example belongs to the example, even when nested.
function divide(source, token) {
  const parts = [[]]
  let fence
  for (const line of source.split('\n')) {
    const match = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (match && !fence) fence = match[1]
    else if (fence && line.trim().startsWith(fence) && /^(`+|~+)$/.test(line.trim())) fence = null
    if (!fence && line.trimEnd() === token) parts.push([])
    else parts.at(-1).push(line)
  }
  if (fence) throw Error('存在未结束的代码块 ' + fence)
  return parts.map((p) => p.join('\n').trim())
}

const normalize = (source) =>
  source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
const validId = /^[A-Za-z][A-Za-z0-9_-]*$/

export const bilingualPattern = /`[^`]*`|\[\[(?!\[)((?:(?!\]\]).)*?)\|\|([^\n]*?)\]\]/g

export function localized(text, lang) {
  return text.replace(bilingualPattern, (whole, zh, en) => {
    if (zh === undefined) return whole
    if (!zh.trim() || !en.trim()) throw Error('双语内容两侧均需填写')
    return (lang?.startsWith('en') ? en : zh).trim()
  })
}

function parsePage(piece, meta, refs, minutes, choices, catalog) {
  const lines = piece.split('\n')
  const page = { layout: 'plain' }
  const seen = new Set()
  while (lines.length && (lines[0].startsWith('@') || !lines[0].trim())) {
    const line = lines.shift().trim()
    if (!line) continue
    const [, key, value] = line.match(/^@(\S+)\s*(.*)$/)
    if (!fields.has(key)) throw Error('未知指令 @' + key)
    if (seen.has(key)) throw Error('重复指令 @' + key)
    seen.add(key)
    if (flags.has(key) && value) throw Error('@' + key + ' 独占一行，不需要参数')
    if (!flags.has(key) && !value) throw Error('@' + key + ' 缺少参数')
    page[key] = value || true
  }
  if (page.draft) return null
  if (page.lang) {
    if (!['zh', 'zh-CN', 'en'].includes(page.lang)) throw Error('@lang 请用 zh 或 en')
    if (!meta.lang.startsWith(page.lang)) return null
  }
  if (page.format) page.format = parseFormat(page.format)
  // Only replace explicit template keys, never interpret TeX groups or fenced code.
  const substitute = (value) =>
    localized(value, meta.lang).replace(/`[^`]*`|\$[^$]*\$|\{\{([a-zA-Z][\w-]*)\}\}/g, (text, key) => {
      if (!key) return text
      if (!Object.hasOwn(meta, key)) throw Error('未定义变量 ' + key)
      return meta[key]
    })
  for (const key of seen) if (typeof page[key] === 'string') page[key] = substitute(page[key])
  // Filter before evaluating citations. The appendix boundary applies even if its first page is filtered.
  if (!includesPage(page, minutes, choices)) return { skipped: true, appendix: page.appendix }
  if (page.asset) attachAsset(page, catalog, meta.lang)
  if (!layouts.includes(page.layout)) throw Error('未知版式 ' + page.layout)
  if (page.id && !validId.test(page.id)) throw Error('页名需以英文字母开头，只含英文、数字、- 或 _')
  if (page.outline && page.layout !== 'cover') throw Error('@outline 仅用于 cover 封面')
  if (page.video && !page.image) throw Error('@video 还需要 @image 作为静态封面')
  if (page.theme && !themes.includes(page.theme)) throw Error('未知主题 ' + page.theme)
  const citations = new Set()
  function cite(key) {
    const entry = refs.cite(key)
    citations.add(entry)
    return '<sup class="inline-cite">[' + entry.index + ']</sup>'
  }
  if (page.cite)
    page.cite
      .split(/[,\s，]+/)
      .filter(Boolean)
      .forEach(cite)
  // Citations in private notes never enter the public bibliography.
  const inline = (text) =>
    text.replace(/`[^`]*`|\$[^$]*\$|\[@([^\s\]]+)\]/g, (match, key) => (key ? cite(key) : match))
  let inNotes = false
  let fence
  let displayMath = false
  const expanded = lines
    .map((line) => {
      const match = /^ {0,3}(`{3,}|~{3,})/.exec(line)
      if (match && !fence) fence = match[1]
      else if (fence && line.trim().startsWith(fence) && /^(`+|~+)$/.test(line.trim())) fence = null
      if (!fence && line.trim() === '$$') displayMath = !displayMath
      if (!fence && line.trimEnd() === '>>>') inNotes = true
      if (fence || displayMath) return line
      return inNotes ? substitute(line) : inline(substitute(line))
    })
    .join('\n')
  if (displayMath) throw Error('缺少公式结束标记 $$')
  const [body, ...notes] = divide(expanded, '>>>')
  page.notes = notes.join('\n')
  const title = body.match(/^#[ \t]+([^\n]+)/)
  if (!title || !title[1].trim()) throw Error('在指令之后需要一行 # 标题')
  page.title = title[1]
  page.columns = divide(body.slice(title[0].length), '+++')
  if (page.columns.length > 2) throw Error('+++ 最多分成两栏')
  if (page.columns.length === 2 && page.image)
    throw Error('请在双栏内用 Markdown 图片，或移除 +++ 改用 @image')
  for (const key of ['caption', 'takeaway', 'credit']) if (page[key]) page[key] = inline(page[key])
  page.citations = [...citations]
  return page
}

export function readDeck(source, options = {}) {
  const decks = readVersions(source, options)
  return decks.find((d) => d.isDefault)
}

export function readVersions(
  source,
  { file = 'slides.md', loadSection, refs = {}, loadBib = () => ({}), catalog = {} } = {},
) {
  const pieces = divide(normalize(source), '---')
  if (pieces.shift() !== '' || pieces.length < 2) throw Error(file + ' 开头需要一对 --- 包围的 YAML 信息')
  const meta = parse(pieces.shift())
  if (!meta || typeof meta.title !== 'string' || !meta.title.trim()) throw Error(file + ' 缺少报告标题 title')
  meta.file ??= 'talk'
  if (typeof meta.file !== 'string' || !/^[A-Za-z0-9_-]+$/.test(meta.file))
    throw Error('file 仅可使用英文、数字、- 和 _')
  if (meta.theme && !themes.includes(meta.theme)) throw Error('未知主题，请选 ' + themes.join(', '))
  const library = loadBib(meta.bibliography)
  for (const key of Object.keys(refs))
    if (Object.hasOwn(library, key)) throw Error('YAML 与 BibTeX 文献键重复 ' + key)
  const choices = durations(meta)
  const preferred = meta.defaultDuration ?? choices.at(-1)
  const records = { ...library, ...refs }
  const langs = meta.languages ?? [meta.lang || 'zh-CN']
  if (
    !Array.isArray(langs) ||
    !langs.length ||
    !langs.every((l) => typeof l === 'string' && /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(l)) ||
    new Set(langs.map((l) => l.slice(0, 2))).size !== langs.length
  )
    throw Error('languages 请用 [zh-CN, en]，每种语言只列一次')
  const decks = langs.flatMap((lang, li) =>
    choices.map((minutes) => {
      try {
        const { translations, ...base } = meta
        const local = { ...base, lang }
        const overrides = translations?.[lang] ?? {}
        for (const [key, value] of Object.entries(overrides)) {
          if (
            !['title', 'subtitle', 'event', 'date', 'author', 'affiliation'].includes(key) ||
            typeof value !== 'string' ||
            !value.trim()
          )
            throw Error('请检查 translations.' + lang + '.' + key)
          local[key] = value
        }
        const deck = variant(pieces, { meta: local, file, loadSection, records, minutes, choices, catalog })
        const primary = minutes === preferred
        const suffix = li ? '-' + lang.toLowerCase() : ''
        return {
          ...deck,
          minutes,
          isDefault: !li && primary,
          preview:
            (li ? lang.toLowerCase() + '-' : '') + (primary ? 'index.html' : 'version-' + minutes + '.html'),
          slug: meta.file + suffix + (minutes ? '-' + minutes + 'min' : ''),
          plan: budget(deck.slides, minutes),
        }
      } catch (error) {
        throw Error(
          (langs.length > 1 ? lang + ' · ' : '') + (minutes ? minutes + ' 分钟版 · ' : '') + error.message,
        )
      }
    }),
  )
  for (const deck of decks)
    deck.alternates = decks
      .filter((other) => other !== deck && other.minutes === deck.minutes)
      .map((d) => ({ lang: d.meta.lang, url: d.preview }))
  return decks
}

function variant(pieces, { meta, file, loadSection, records, minutes, choices, catalog }) {
  const index = referenceIndex(records)
  const pages = [],
    ids = new Set()
  let chapter = '',
    appendix = false
  function add(pieces, filename) {
    for (const [i, piece] of pieces.entries()) {
      if (!piece) continue
      const where = filename + ' 第 ' + (i + 1) + ' 段'
      try {
        const include = piece.match(/^@include\s+(sections\/[\w-]+\.md)$/)
        if (include) {
          if (!loadSection || filename !== file) throw Error('只允许在主稿用 @include 引入章节')
          add(divide(normalize(loadSection(include[1])), '---'), include[1])
          continue
        }
        const page = parsePage(piece, meta, index, minutes, choices, catalog)
        if (!page) continue
        if (page.id && ids.has(page.id)) throw Error('页名重复 #' + page.id)
        if (page.id) ids.add(page.id)
        if (page.appendix && !appendix) {
          appendix = true
          chapter = meta.lang?.startsWith('en') ? 'Appendix' : '附录'
        }
        if (page.skipped) continue
        if (page.chapter) chapter = page.chapter
        pages.push({ ...page, chapter, appendix, where })
      } catch (e) {
        throw Error(where + ' · ' + e.message)
      }
    }
  }
  add(pieces, file)
  const active = minutes && !index.used.size ? pages.filter((p) => p.layout !== 'references') : pages
  const slides = paginate(active, index.used, ids)
  if (!slides.length || slides[0].appendix) throw Error(file + ' 至少需要一页正文')
  const mainCount = slides.filter((p) => !p.appendix).length
  const chapters = [...new Set(slides.map((p) => p.chapter).filter(Boolean))]
  numberAssets(slides, meta.lang)
  return { meta, slides, chapters, mainCount }
}
