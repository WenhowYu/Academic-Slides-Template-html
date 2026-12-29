import { randomBytes } from 'node:crypto'
import { editModel, saveEdits } from './edit.mjs'
import { read } from './files.mjs'
import { build } from './build.mjs'

const token = randomBytes(24).toString('hex')
const routes = {
  '/edit': ['theme/editor.html', 'text/html'],
  '/_edit/editor.js': ['theme/editor.js', 'text/javascript'],
  '/_edit/runs.js': ['theme/runs.js', 'text/javascript'],
  '/_edit/selection.js': ['theme/selection.js', 'text/javascript'],
  '/_edit/format.js': ['theme/format.js', 'text/javascript'],
  '/_edit/editor.css': ['theme/editor.css', 'text/css'],
}
export async function editRequest(req, res, url) {
  const local = '127.0.0.1:' + req.socket.localPort
  const respond = (status, body, format = 'application/json') => {
    res.writeHead(status, {
      'Content-Type': format + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(format === 'application/json' ? JSON.stringify(body) : body)
  }
  try {
    if (req.headers.host !== local) return respond(403, { error: '请使用终端显示的 127.0.0.1 地址' })
    if (Object.hasOwn(routes, url.pathname) && req.method === 'GET') {
      const [file, format] = routes[url.pathname]
      return respond(200, read(file).replace('__EDIT_TOKEN__', token), format)
    }
    if (req.headers['x-slides-edit'] !== token)
      return respond(403, { error: '编辑连接已失效，请重新打开编辑器' })
    if (url.pathname === '/_edit/model' && req.method === 'GET')
      return respond(200, editModel(url.searchParams.get('deck')))
    if (url.pathname !== '/_edit/save' || req.method !== 'POST') return respond(404, { error: '未知操作' })
    if (req.headers.origin !== 'http://' + local || req.headers['content-type'] !== 'application/json')
      return respond(403, { error: '请从本地编辑页保存' })
    const bytes = []
    let length = 0
    for await (const part of req) {
      length += part.length
      if (length > 1024 * 1024) return respond(413, { error: '这次改动过多，请分批保存' })
      bytes.push(part)
    }
    const result = saveEdits(JSON.parse(Buffer.concat(bytes).toString('utf8')), () =>
      build({ initial: false }),
    )
    respond(200, result)
  } catch (e) {
    respond(e.status || 400, { error: e.message })
  }
}

// Only served over loopback. The portable slides and handouts stay read-only.
export const entry = `<script>
(()=>{
  if(location.search.includes('paper'))return
  const page=location.pathname.split('/').pop()||'index.html'
  if(page==='versions.html'){
    const a=document.createElement('a')
    a.href='/edit'
    a.textContent='图文微调 ↗'
    document.querySelector('.planner nav').append(a)
    return
  }
  const tools=document.querySelector('body[data-guide] .tools')
  if(!tools||! /^(?:[a-z]{2}(?:-[a-z]{2,4})?-)?(?:index|version-\\d+)\\.html$/.test(page))return
  function open(){window.open('/edit?deck='+encodeURIComponent(page)+location.hash,'_blank','noopener')}
  const button=document.createElement('button')
  const zh=document.documentElement.lang.startsWith('zh')
  button.title=zh?'图文微调 (M)':'Edit slide (M)'
  button.textContent=zh?'编辑':'Edit'
  const last=document.querySelector('dialog:has(> h2) > p:has(> kbd):last-child')
  if(last){
    const hint=document.createElement('p')
    const key=document.createElement('kbd')
    key.textContent='M'
    hint.append(key,zh?'编辑文字和图片':'Edit text on this slide')
    last.before(hint)
  }
  button.style.cssText='font-size:14px;white-space:nowrap;padding-inline:10px'
  button.onclick=open
  tools.append(button)
  document.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||event.key.toLowerCase()!=='m'||event.target.matches('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return
    event.preventDefault()
    event.stopImmediatePropagation()
    open()
  },true)
})()
</script>`
