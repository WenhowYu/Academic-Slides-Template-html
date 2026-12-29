import { createHash } from 'node:crypto'
import { loadMedia, mediaPage, reportPage } from './media.mjs'
import { planner } from './planner.mjs'
import { iconGuide } from './icons.mjs'
import { mkdirSync, readdirSync, writeFileSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderDeck } from './render.mjs'
import { resources, loadVersions, read } from './files.mjs'
import { readDeck } from './source.mjs'
import { loadBibliography } from './references.mjs'
import { guide } from './guide.mjs'

const fonts = [
  ['@fontsource-variable/manrope', 'manrope-latin-wght-normal', 'display'],
  ['@fontsource-variable/ibm-plex-sans', 'ibm-plex-sans-latin-wght-normal', 'body'],
  ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal', 'mono'],
]

function runtime() {
  mkdirSync('dist/lib/fonts', { recursive: true })
  mkdirSync('dist/lib/licenses', { recursive: true })
  for (const [pkg, file, name] of fonts) {
    copyFileSync('node_modules/' + pkg + '/files/' + file + '.woff2', 'dist/lib/' + name + '.woff2')
    copyFileSync('node_modules/' + pkg + '/LICENSE', 'dist/lib/licenses/' + name + '.txt')
  }
  for (const pkg of ['reveal.js', 'katex', 'lucide-static'])
    copyFileSync('node_modules/' + pkg + '/LICENSE', 'dist/lib/licenses/' + pkg + '.txt')
  for (const name of ['reveal.css', 'reveal.js']) {
    writeFileSync(
      'dist/lib/' + name,
      read('node_modules/reveal.js/dist/' + name).replace(/^\/\/# sourceMappingURL=.*$/gm, ''),
    )
  }
  // Keep only WOFF2 to make standalone files portable and small.
  const css = read('node_modules/katex/dist/katex.min.css')
  writeFileSync('dist/lib/katex.min.css', css.replace(/(format\(["']?woff2["']?\)),[^;}]+/g, '$1'))
  for (const name of readdirSync('node_modules/katex/dist/fonts').filter((f) => f.endsWith('.woff2')))
    copyFileSync('node_modules/katex/dist/fonts/' + name, 'dist/lib/fonts/' + name)
}

let previous = new Set()

export function build({ initial = true } = {}) {
  const catalog = loadMedia()
  const decks = loadVersions(catalog)
  // Local previews on the same localhost port may belong to different copied projects.
  const project = createHash('sha256').update(process.cwd()).digest('hex').slice(0, 16)
  const files = new Set()
  const previews = decks.map((deck) => {
    try {
      const result = resources(renderDeck(deck, { planner: true, project }), deck)
      for (const name of result.files) files.add(name)
      return { deck, html: result.html }
    } catch (e) {
      throw Error((deck.minutes ? deck.minutes + ' 分钟版 · ' : '') + e.message)
    }
  })
  const plans = planner(previews)
  const media = mediaPage(catalog, decks, files)
  const gallery = guide()
  const file = 'docs/examples/features.md'
  const demo = renderDeck(readDeck(read(file), { file, loadBib: loadBibliography }))
  const labFile = 'docs/examples/lab.md'
  const samples = loadMedia('docs/examples/materials.yml')
  const lab = readDeck(read(labFile), { file: labFile, catalog: samples, loadBib: loadBibliography })
  const labPreview = resources(renderDeck(lab), lab).html
  const styles =
    read('theme/theme.css') +
    '\n' +
    read('theme/features.css') +
    read('theme/advanced.css') +
    '\n' +
    (existsSync('custom.css') ? read('custom.css') : '')
  // All validation precedes replacement, so a typo leaves the previous preview usable.
  if (initial || !existsSync('dist/lib/reveal.js')) {
    runtime()
    writeFileSync('dist/icons.html', iconGuide())
    rmSync('dist/assets', { recursive: true, force: true })
  }
  for (const file of previous) if (!files.has(file)) rmSync(join('dist', file), { force: true })
  for (const file of files) {
    const out = join('dist', file)
    if (
      !existsSync(out) ||
      statSync(file).mtimeMs > statSync(out).mtimeMs ||
      statSync(file).size !== statSync(out).size
    ) {
      mkdirSync(dirname(out), { recursive: true })
      copyFileSync(file, out)
    }
  }
  previous = files
  for (const file of [
    'player.js',
    'advanced.js',
    'features.js',
    'icons.js',
    'rehearsal.js',
    'rehearsal.css',
    'planner.css',
    'guide.css',
  ])
    copyFileSync('theme/' + file, 'dist/' + file)
  writeFileSync('dist/theme.css', styles)
  writeFileSync('dist/layouts.html', gallery)
  writeFileSync('dist/features.html', demo)
  writeFileSync('dist/lab.html', labPreview)
  writeFileSync('dist/lab-media.html', mediaPage(samples, [{ ...lab, preview: 'lab.html' }], new Set(), true))
  writeFileSync('dist/versions.html', plans)
  writeFileSync('dist/media.html', media)
  if (!existsSync('dist/quality.html'))
    writeFileSync(
      'dist/quality.html',
      reportPage('演讲质量检查', '运行 npm run check 即可生成逐页质量报告。', ''),
    )
  for (const name of readdirSync('dist')) {
    if (
      /^(?:[a-z]{2}(?:-[a-z]{2,4})?-index|(?:[a-z]{2}(?:-[a-z]{2,4})?-)?version-\d+)\.html$/.test(name) &&
      !decks.some((d) => d.preview === name)
    )
      rmSync(join('dist', name))
  }
  for (const { deck, html } of previews) {
    writeFileSync('dist/' + deck.preview, html)
    console.log(
      'dist/' +
        deck.preview +
        ' · ' +
        (deck.minutes ? deck.minutes + ' 分钟 · ' : '') +
        deck.mainCount +
        ' 页正文 + ' +
        (deck.slides.length - deck.mainCount) +
        ' 页附录',
    )
  }
  return decks
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) build()
