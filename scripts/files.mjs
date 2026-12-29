import { readFileSync, existsSync, realpathSync, statSync } from 'node:fs'
import { resolve, sep, posix } from 'node:path'
import { parse } from 'yaml'
import { parse as parseHTML, serialize } from 'parse5'
import { loadBibliography } from './references.mjs'
import { readVersions } from './source.mjs'

export const read = (path) => readFileSync(path, 'utf8')

export function loadVersions(catalog = {}, source = read) {
  const refs = existsSync('references.yml') ? (parse(read('references.yml')) ?? {}) : {}
  return readVersions(source('slides.md'), { refs, catalog, loadSection: source, loadBib: loadBibliography })
}

// Visit parsed HTML attributes, not snippets of HTML shown on a slide as text.
export function resources(html, deck, transform = (url) => url) {
  const tree = parseHTML(html)
  const files = new Set()
  const targets = new Set(deck.slides.flatMap((s, i) => [String(i + 1), s.id].filter(Boolean)))
  function visit(node, where) {
    const attrs = node.attrs ?? []
    const page = attrs.find((a) => a.name === 'data-page')?.value
    if (page) where = deck.slides[Number(page) - 1]?.where ?? where
    for (const attr of attrs) {
      const url = attr.value
      if (node.tagName === 'a' && attr.name === 'href' && url.startsWith('#') && !targets.has(url.slice(1)))
        throw Error(where + ' · 跳转目标不存在 ' + url)
      if (
        !['img', 'video', 'audio', 'source', 'track'].includes(node.tagName) ||
        !['src', 'poster'].includes(attr.name) ||
        url.startsWith('data:')
      )
        continue
      const path = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\.\//, '')
      if (!path.startsWith('assets/') || path.includes('\\') || posix.normalize(path) !== path)
        throw Error(where + ' · 素材请先放进 assets/ 目录，再写相对路径 ' + url)
      if (!existsSync(path) || !statSync(path).isFile()) throw Error(where + ' · 找不到素材 ' + path)
      if (!realpathSync(path).startsWith(resolve('assets') + sep))
        throw Error(where + ' · 素材必须位于 assets/ 内 ' + path)
      files.add(path)
      attr.value = transform(url, path)
    }
    for (const child of node.childNodes ?? []) visit(child, where)
  }
  visit(tree, 'slides.md')
  return { html: serialize(tree), files }
}
