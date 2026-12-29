// Build a self-contained copy of the public documentation. Never read a talk or its assets.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
import { marked } from 'marked'
import { escape } from './common.mjs'

const repo = 'https://github.com/WenhowYu/Academic-Slides-Template-html'
const version = JSON.parse(readFileSync('package.json', 'utf8')).version
const chapters = [
  ['getting-started', '第一份报告'],
  ['editing', '图文微调'],
  ['authoring', '写作与排版'],
  ['features', '科研组件与放映'],
  ['rehearsal', '多时长与排练'],
  ['advanced', '进阶与维护'],
]
const contents = []
const pages = chapters.map(([id, title], index) => {
  const number = String(index + 1).padStart(2, '0')
  const sections = []
  const body = marked.parse(readFileSync('docs/' + id + '.md', 'utf8'), {
    walkTokens(token) {
      if (token.type === 'image') {
        if (!/^examples\/[a-z-]+\.png$/.test(token.href)) throw Error('无效的教程插图 ' + token.href)
        token.href = 'data:image/png;base64,' + readFileSync('docs/' + token.href).toString('base64')
      }
      if (token.type !== 'link' || /^https?:/.test(token.href)) return
      const [file, anchor] = token.href.split('#')
      const page = file ? file.replace(/\.md$/, '') : id
      if (chapters.some(([key]) => key === page)) {
        token.href = '#' + page + (anchor ? '-' + anchor : '')
      } else {
        token.href = repo + '/blob/main/' + posix.join('docs', token.href)
      }
    },
    renderer: Object.assign(new marked.Renderer(), {
      heading({ tokens, depth, text }) {
        const inner = this.parser.parseInline(tokens)
        if (depth === 1) return '<h1>' + inner + '</h1>'
        if (depth !== 2) return `<h${depth}>${inner}</h${depth}>`
        const slug = escape(id + '-' + text.replace(/\s+/g, '-'))
        sections.push(`<a href="#${slug}">${inner}</a>`)
        return `<h2 id="${slug}">${inner}</h2>`
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens)
        const target = href.startsWith('#') ? escape(decodeURIComponent(href)) : escape(href)
        return `<a href="${target}"${title ? ` title="${escape(title)}"` : ''}>${inner}</a>`
      },
    }),
  })
  contents.push(`<a href="#${id}"><b>${number}</b>${title}</a>`)
  return `<article id="${id}"><small>${number} / 06　　${title}</small>${body.replace(
    '</h1>',
    '</h1><div class="index">' + sections.join('') + '</div>',
  )}<a class="top" href="#top">↑ 返回目录</a></article>`
})

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Research Slides · 学术报告模板使用教程</title>
<style>
*{box-sizing:border-box}
html{scroll-padding-top:28px;scroll-behavior:smooth}
body{margin:0;background:#f6f5f0;color:#17221f;font:16px/1.82 system-ui,-apple-system,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased}
a{color:#0b6b58;text-underline-offset:4px}
a:hover{color:#9c2f2b}
main{max-width:1220px;margin:auto;display:grid;grid-template-columns:236px minmax(0,1fr);gap:56px;padding:44px 4%}
nav{position:sticky;top:32px;align-self:start;max-height:calc(100vh - 56px);overflow:auto;background:#ffffff;border:1px solid #dfe2db;border-radius:16px;padding:22px 18px;box-shadow:0 6px 24px rgba(15,28,22,.045)}
nav strong{display:block;font-size:21px;letter-spacing:-.02em;color:#141918}
nav p,article>small{color:#586862;font-size:12.5px;font-weight:600;letter-spacing:.08em;margin:4px 0 22px;text-transform:uppercase}
nav a{display:flex;align-items:center;text-decoration:none;padding:9px 11px;border-radius:9px;color:#273833;font-weight:580;font-size:15px;margin-bottom:4px;transition:background-color .15s,color .15s}
nav b{font:600 12px ui-monospace,Consolas,monospace;margin-right:12px;color:#627871}
nav a[aria-current],nav a:hover{background:#e4f1ec;color:#0b6b58}
nav a[aria-current] b{color:#0b6b58}
nav footer{border-top:1px solid #e5e8e2;padding-top:14px;margin-top:20px;color:#63706c;font-size:12.5px;line-height:1.65}
article{background:#ffffff;border:1px solid #dfe2db;border-radius:18px;padding:40px 46px 44px;margin-bottom:36px;box-shadow:0 6px 24px rgba(15,28,22,.04)}
article>small{display:inline-block;margin:0 0 8px;color:#0b6b58}
h1,h2,h3{line-height:1.32;text-wrap:balance;color:#141918}
h1{font-size:clamp(28px,3.6vw,38px);margin:4px 0 20px;letter-spacing:-.025em}
h2{margin:40px 0 14px;font-size:24px;padding-top:8px}
h3{margin:28px 0 10px;font-size:18.5px}
hr{border:0;border-top:1px solid #e4e7e0;margin:28px 0}
.index{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 28px}
.index a{font-size:13.5px;font-weight:550;border-radius:999px;text-decoration:none;padding:5px 13px;background:#eef5f2;color:#0b6b58;border:1px solid #d5e6df}
.index a:hover{background:#dcece6;color:#085243}
ul,ol{padding-left:1.45em}
li{margin:8px 0}
blockquote{margin:22px 0;padding:14px 20px;background:#f3f8f5;border-left:4px solid #0b6b58;border-radius:0 10px 10px 0;color:#273b35}
blockquote p{margin:6px 0}
blockquote ul,blockquote ol{margin:8px 0 4px}
img{display:block;width:100%;height:auto;border:1px solid #dce1da;border-radius:12px;margin:24px auto;box-shadow:0 6px 20px rgba(15,28,22,.06)}
table{font-size:14.5px;line-height:1.65;width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #dde2dc;border-radius:12px;overflow:hidden;margin:18px 0}
td,th{padding:11px 15px;text-align:left;vertical-align:top;border-bottom:1px solid #e7ebe5;border-right:1px solid #edf0eb}
tr:last-child td{border-bottom:0}
td:last-child,th:last-child{border-right:0}
th{background:#f2f5f2;color:#30403b;font-weight:650}
td:first-child,th:first-child{min-width:168px}
code{font:.88em/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;background:#eef1ed;color:#1a2b26;border-radius:5px;padding:2px 6px}
pre{position:relative;background:#13211e;color:#eef7f4;border-radius:12px;padding:20px 22px;white-space:pre-wrap;overflow-wrap:anywhere;margin:18px 0}
pre code{padding:0;background:none;color:inherit}
pre button{float:right;border:1px solid #486b62;background:#1d3530;color:#eef7f4;border-radius:7px;padding:5px 11px;font-size:12.5px;cursor:pointer;margin-left:12px}
pre button:hover{background:#284942}
.top{display:inline-block;margin-top:26px;font-size:14px;font-weight:550;text-decoration:none}
@media(max-width:860px){main{display:block;padding:20px 4%}nav{position:static;max-height:none;margin-bottom:24px;padding:18px}nav a{display:inline-flex;margin-right:6px;font-size:14px}nav footer{display:none}nav p{margin-bottom:12px}article{padding:24px 20px 28px}td,th{padding:8px 10px}td:first-child{min-width:76px}table{font-size:13.5px}}
@media print{main{display:block;padding:0}body{font-size:11pt;background:white}nav,button,.top,.index{display:none}article{border:0;box-shadow:none;padding:0;break-before:page}article:first-child{break-before:auto}h2,h3{break-after:avoid}tr,img,blockquote{break-inside:avoid}pre{color:#111;background:#f2f2f2;border:1px solid #ccc}}
</style></head>
<body id="top"><main><nav aria-label="教程章节"><strong>Research Slides</strong><p>中文使用教程　v${escape(version)}</p>
${contents.join('')}
<footer>按 Ctrl + F 或 ⌘ F 全文检索。<br>正文、代码与截图均可离线阅读。<br>点击仓库源码链接需要联网。</footer>
</nav><div>${pages.join('\n')}</div></main>
<script>
const links = Array.from(document.querySelectorAll('nav a'))
function update(){
  let active = links[0]
  for(const link of links) if(document.querySelector(link.hash).getBoundingClientRect().top < 110) active = link
  if (!active.hasAttribute('aria-current')) {
    for (const link of links) link.removeAttribute('aria-current')
    active.setAttribute('aria-current','location')
  }
}
update()
addEventListener('scroll', update, {passive:true})
for(const pre of document.querySelectorAll('pre')){
  const code = pre.querySelector('code')
  const button = document.createElement('button')
  button.textContent = '复制'
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      button.textContent = '已复制 ✓'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      button.textContent = '请按 Ctrl+C 或 ⌘C'
    }
    setTimeout(()=>button.textContent = '复制',2200)
  }
  pre.prepend(button)
}
</script></body></html>`
mkdirSync('exports', { recursive: true })
writeFileSync('exports/guide.html', html)
console.log('exports/guide.html · 已内嵌教程和插图')
