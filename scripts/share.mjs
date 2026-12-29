// Public, single-file version. The regular build keeps presenter notes.
import { copyFileSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, extname, resolve, sep } from 'node:path'
import { build } from './build.mjs'
import { resources } from './files.mjs'
import { renderDeck } from './render.mjs'

const mime = {
  woff2: 'font/woff2',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  vtt: 'text/vtt',
}
function local(path) {
  const file = resolve('dist', path)
  if (!file.startsWith(resolve('dist') + sep)) throw Error('路径超出 dist 目录 ' + path)
  return file
}
const read = (path) => readFileSync(local(path), 'utf8')
function data(path) {
  if (path.startsWith('data:')) return path
  const type = mime[extname(path).slice(1).toLowerCase()]
  if (!type) throw Error('无法内嵌 ' + path + '，请使用本地图片、字体、音视频')
  return 'data:' + type + ';base64,' + readFileSync(local(path), 'base64')
}

const decks = build()
mkdirSync('exports', { recursive: true })
const licenses = readdirSync('dist/lib/licenses')
  .map((f) => read('lib/licenses/' + f))
  .join('\n')
  .replaceAll('-->', '-- >')
// Omit notes before rendering, including any media inside them.
for (const deck of decks) {
  const slug = deck.slug
  const publicDeck = renderDeck(deck, { notes: false })
  let html = resources(
    publicDeck,
    deck,
    (url, path) => data(path) + (url.includes('#') ? url.slice(url.indexOf('#')) : ''),
  )
    .html.replace(/<link rel="stylesheet"(?: media="screen")? href="([^"]+)">/g, (_, file) => {
      const css = read(file).replace(/url\(["']?([^'")]+)["']?\)/g, (tag, path) =>
        path.startsWith('data:') ? tag : 'url(' + data(dirname(file) + '/' + path) + ')',
      )
      return (file === 'lib/reveal.css' ? '<style media="screen">' : '<style>') + css + '</style>'
    })
    .replace(
      /<script src="([^"]+)"><\/script>/g,
      (_, file) => '<script>' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>',
    )
  html += '\n<!-- Bundled licenses\n' + licenses + '\n-->'
  writeFileSync('exports/' + slug + '.html', html)
  console.log('exports/' + slug + '.html · 已移除讲稿')
  if (deck.isDefault && deck.minutes)
    copyFileSync('exports/' + slug + '.html', 'exports/' + deck.meta.file + '.html')
}
