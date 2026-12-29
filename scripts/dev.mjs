import { editRequest, entry } from './edit-server.mjs'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, createReadStream, statSync, watch, readFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { build } from './build.mjs'

let port = Number(process.env.PORT || 4173)
const streams = new Set()
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  mp4: 'video/mp4',
  webm: 'video/webm',
  woff2: 'font/woff2',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
}
const client = `<script>
  new EventSource('/_reload').onmessage=e=>{
    const {error}=JSON.parse(e.data)
    if(!error)return location.reload()
    const box=document.getElementById('build-error')||document.createElement('pre')
    box.id='build-error'
    box.style.cssText='position:fixed;top:0;left:0;width:100%;box-sizing:border-box;max-height:60vh;overflow:auto;margin:0;z-index:10000;white-space:pre-wrap;background:#661f1a;color:white;padding:24px;font:18px/1.6 monospace'
    box.textContent='暂时无法更新预览。修改后保存即可重试。\\n'+error
    document.body.append(box)
  }
</script>`
let error = ''
const send = (res) => res.write('data: ' + JSON.stringify({ error }) + '\n\n')
function refresh(initial) {
  try {
    build({ initial })
    error = ''
  } catch (e) {
    error = e.message
    console.error(error)
  }
  for (const stream of streams) send(stream)
}
refresh(true)
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    if (path === '/edit' || path.startsWith('/_edit/')) return editRequest(req, res, url)
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
    if (path === '/_reload') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
      res.write(': ready\n\n')
      streams.add(res)
      if (error) send(res)
      res.on('close', () => streams.delete(res))
      return
    }
    const file = resolve('dist', '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(resolve('dist') + sep)) throw Error()
    if (error && !existsSync(file) && file.endsWith('.html')) {
      return res
        .writeHead(200, { 'Content-Type': types.html })
        .end('<!doctype html><body>' + client + '</body>')
    }
    if (!statSync(file).isFile()) throw Error()
    const { size } = statSync(file)
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
    const start = range ? Number(range[1]) : 0,
      end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start > end && size) return res.writeHead(416).end()
    let headers = {
      'Content-Type': types[extname(file).slice(1)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Accept-Ranges': 'bytes',
    }
    if (extname(file) === '.html') {
      // Inject live reload only over HTTP so the local build always works offline.
      return res
        .writeHead(200, headers)
        .end(readFileSync(file, 'utf8').replace('</body>', () => entry + client + '</body>'))
    }
    if (range) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size
    res.writeHead(range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 })
    if (!size) return res.end()
    createReadStream(file, { start, end })
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    res.writeHead(404).end('Not found')
  }
})
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && !process.env.PORT && port < 4193) {
    server.listen(++port, '127.0.0.1')
  } else throw err
})
server.once('listening', () => {
  const url = 'http://127.0.0.1:' + server.address().port
  console.log(
    '图文微调 ' +
      url +
      '/edit\n时长与排练 ' +
      url +
      '/versions.html\n报告 ' +
      url +
      '\n版式 ' +
      url +
      '/layouts.html' +
      '\n演示 ' +
      url +
      '/features.html' +
      '\n图标 ' +
      url +
      '/icons.html',
  )
  if (process.argv.includes('--open') && process.platform === 'darwin')
    spawn('open', [url + (process.argv.includes('--edit') ? '/edit' : '')])
})
server.listen(port, '127.0.0.1')
let timer
function queue() {
  clearTimeout(timer)
  timer = setTimeout(() => refresh(false), 160)
}
watch('.', (_, file) => {
  if (file?.endsWith('.bib') || ['slides.md', 'media.yml', 'references.yml', 'custom.css'].includes(file))
    queue()
})
for (const dir of ['refs', 'assets', 'sections', 'theme', 'docs'])
  if (existsSync(dir)) watch(dir, { recursive: true }, queue)
