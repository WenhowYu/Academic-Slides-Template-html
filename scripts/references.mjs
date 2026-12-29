import { readFileSync, existsSync } from 'node:fs'
import { initSync, parse } from '@retorquere/bibtex-parser'
import { componentFile, escape } from './common.mjs'

let initialized = false
const plain = (s = '') =>
  String(s)
    .replace(/<\/?(?:i|b|sup|sub|sc|span|em|strong)(?: [^>]+)?>/gi, '')
    .trim()

export function bibEntries(input, path = 'references.bib') {
  if (!initialized) {
    const wasm = new URL(import.meta.resolve('@retorquere/bibtex-parser/bibtex_parser_bg.wasm'))
    initSync({ module: readFileSync(wasm) })
    initialized = true
  }
  const { entries, errors } = parse(input, {
    english: [],
    caseProtection: 'off',
    richURL: false,
    unsupported: 'text',
  })
  if (errors.length) throw Error(path + ' · ' + errors[0].error)
  const refs = Object.create(null)
  for (const { key, fields: f } of entries) {
    if (!key || Object.hasOwn(refs, key)) throw Error(path + ' · 空白或重复的文献键 ' + key)
    const people = f.author ?? f.editor ?? []
    const names = people.map((a) =>
      plain(a.name || [a.firstName, a.prefix, a.lastName, a.suffix].filter(Boolean).join(' ')),
    )
    const authors = names.slice(0, 5).join(', ') + (names.length > 5 ? ', et al.' : '')
    const short = plain(people[0]?.lastName || people[0]?.name || f.organization || key)
    const year = plain(f.year || f.date?.slice(0, 4))
    const venue = plain(f.journal || f.journaltitle || f.booktitle || f.publisher || f.eprint || '')
    const doi = plain(f.doi)
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '')
    const link = doi ? 'https://doi.org/' + doi : plain(f.url)
    // Deliberately omit local filenames, abstracts, notes, and raw library text.
    refs[key] = {
      title: plain(f.title) || key,
      authors,
      venue,
      year,
      short: [short + (people.length > 1 ? ' et al.' : ''), year].filter(Boolean).join(', '),
      link: /^https?:\/\/[^\s]+$/i.test(link) ? link : '',
    }
  }
  return refs
}

export function loadBibliography(setting) {
  const files =
    setting === undefined ? (existsSync('references.bib') ? ['references.bib'] : []) : [setting].flat()
  const refs = Object.create(null)
  for (const file of files) {
    const entries = bibEntries(componentFile(file, '.bib'), file)
    for (const key of Object.keys(entries)) {
      if (Object.hasOwn(refs, key)) throw Error(file + ' · 不同文献库中的键重复 ' + key)
      refs[key] = entries[key]
    }
  }
  return refs
}

export function referenceIndex(refs) {
  const used = new Map()
  function cite(key) {
    const record = refs[key]
    if (!Object.hasOwn(refs, key) || !record || (typeof record === 'string' ? !record.trim() : !record.short))
      throw Error('references.yml 或 BibTeX 库中缺少文献 ' + key)
    if (!used.has(key)) used.set(key, { key, record, index: used.size + 1 })
    return used.get(key)
  }
  return { cite, used }
}

// A references page may appear before the last citation. Expand only after reading the whole deck.
export function paginate(slides, used, ids) {
  const ordered = [...used.values()]
  return slides.flatMap((slide) => {
    if (slide.layout !== 'references') return [slide]
    if (!ordered.length) throw Error(slide.where + ' · 参考文献页没有可列出的引用')
    if (slide.columns.some(Boolean) || slide.image)
      throw Error(slide.where + ' · references 仅需标题，条目会自动生成')
    const count = Math.ceil(ordered.length / 4)
    return Array.from({ length: count }, (_, i) => {
      const id = slide.id && i ? slide.id + '-' + (i + 1) : slide.id
      if (i && id) {
        if (ids.has(id)) throw Error(slide.where + ' · 参考文献分页重名 ' + id)
        ids.add(id)
      }
      return {
        ...slide,
        id,
        entries: ordered.slice(i * 4, i * 4 + 4),
        title: slide.title + (count > 1 ? '　' + (i + 1) + ' / ' + count : ''),
      }
    })
  })
}
export function formattedRef({ record, index }, md, full = false) {
  const number = `<span class="cite-index">[${index}]</span>`
  if (typeof record === 'string') return number + ' ' + md.parseInline(record)
  const { title, authors, short, venue, year, link } = record
  const text = escape(full ? title : short)
  const label = link ? `<a href="${escape(link)}" target="_blank" rel="noopener">${text}</a>` : text
  if (!full) return number + ' ' + label
  return (
    number +
    `<div><b>${label}</b><small>${escape([authors, venue, year].filter(Boolean).join(', '))}</small></div>`
  )
}
