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
        token.href = repo + '/blob/v' + version + '/' + posix.join('docs', token.href)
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
    }),
  })
  contents.push(`<a href="#${id}"><b>${number}</b>${title}</a>`)
  return `<article id="${id}"><small>${number} / 06　　${title}</small>${body.replace(
    '</h1>', '</h1><div class="index">' + sections.join('') + '</div>',
  )}<a class="top" href="#top">↑ 返回目录</a></article>`
})

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Research Slides · 学术报告模板使用教程</title>
<style>
*{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:#fafaf7;color:#192d29;font:16px/1.8 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
a{color:#006956;text-underline-offset:4px}a:hover{color:#a34725}
main{max-width:1210px;margin:auto;display:grid;grid-template-columns:230px minmax(0,1fr);gap:6%;padding:40px 4%}
nav{position:sticky;top:30px;align-self:start;max-height:calc(100vh - 50px);overflow:auto}
nav strong{display:block;font-size:24px;letter-spacing:-.6px}
nav p,small{color:#517069;font-size:13px;font-weight:600;letter-spacing:.06em;margin:0 0 28px}
nav a{display:block;text-decoration:none;padding:10px;border-radius:8px;color:#203b35;font-weight:600}
nav b{font:13px monospace;margin-right:15px;color:#5d7770}
nav a[aria-current],nav a:hover,.index a{background:#e4f2ed;color:#005c4c}
nav footer{border-top:1px solid #d9e1de;padding:16px 0;margin-top:28px;color:#5a6965;font-size:13px}
article{padding-bottom:64px;margin-bottom:54px;border-bottom:1px solid #d4ded9}
h1,h2,h3{line-height:1.32;text-wrap:balance}
h1{font-size:clamp(30px,4vw,42px);margin:12px 0 24px;letter-spacing:-.03em}
h2{margin:48px 0 14px;font-size:26px}h3{margin:32px 0 12px;font-size:20px}
.index{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:26px}
.index a{font-size:14px;border-radius:5px;text-decoration:none;padding:4px 11px}
.index a:hover{background:#cce6dc}ul,ol{padding-left:1.5em}li{margin:10px 0}
img{display:block;width:100%;height:auto;border:1px solid #d9e1de;border-radius:10px;margin:28px auto}
table{font-size:15px;line-height:1.65;width:100%;border-collapse:collapse;background:white}
td,th{padding:11px 15px;text-align:left;vertical-align:top;border:1px solid #dee5e1}
th{background:#ecf2ef}td:first-child{min-width:105px}
code{font: .9em/1.7 ui-monospace,Consolas,monospace;background:#e9eeec;border-radius:4px;padding:2px 4px}
pre{position:relative;background:#152f2b;color:#f3fbf8;border-radius:10px;padding:20px;white-space:pre-wrap;overflow-wrap:anywhere}
pre code{padding:0;background:none}pre button{float:right;border:1px solid #6d9389;background:#23453f;color:white;border-radius:6px;padding:6px 10px;cursor:pointer}
.top{display:inline-block;margin-top:20px;font-size:14px}
@media(max-width:820px){main{display:block;padding:22px 5%}nav{position:static;max-height:none;margin-bottom:28px}nav a{display:inline-block;font-size:14px}nav footer{display:none}nav p{margin-bottom:8px}td,th{padding:7px}td:first-child{min-width:70px}table{font-size:14px}}
@media print{main{display:block;padding:0}body{font-size:11pt;background:white}nav,button,.top,.index{display:none}article{break-before:page}article:first-child{break-before:auto}h2,h3{break-after:avoid}tr,img{break-inside:avoid}pre{color:black;background:#eee}}
</style></head>
<body id="top"><main><nav aria-label="教程章节"><strong>Research Slides</strong><p>学术报告使用教程　v${escape(version)}</p>
${contents.join('')}
<footer>按 Ctrl + F 或 ⌘ F 搜索全文。<br>正文、插图和代码可离线阅读。<br>项目源码链接需要联网。</footer>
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
      button.textContent = '已复制'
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
