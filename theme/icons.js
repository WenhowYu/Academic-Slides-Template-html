const { nodes, featured, tags } = JSON.parse(document.querySelector('#catalog').textContent)
const names = new Set(featured.map((f) => f.name))
const icons = [
  ...featured,
  ...Object.keys(nodes)
    .filter((name) => !names.has(name))
    .map((name) => ({ name })),
]
const $ = (s) => document.querySelector(s)
const groups = ['全部', ...new Set(featured.map((f) => f.group))]
const search = $('input')
let group = '全部',
  visible = 72
const status = $('[role=status]')
const results = $('.icon-results')
for (const category of groups) {
  const btn = document.createElement('button')
  btn.textContent = category
  btn.onclick = () => {
    group = category
    visible = 72
    render()
  }
  $('nav').append(btn)
}
async function copy(name) {
  const snippet = ':icon[' + name + ']'
  try {
    await navigator.clipboard.writeText(snippet)
    status.textContent = '已复制　' + snippet
  } catch {
    status.textContent = '请按 ⌘C 或 Ctrl+C　'
    const code = document.createElement('code')
    code.textContent = snippet
    status.append(code)
    getSelection().selectAllChildren(code)
  }
}
function render() {
  for (const btn of $('nav').children) btn.setAttribute('aria-pressed', String(btn.textContent === group))
  const query = search.value.trim().toLowerCase()
  const matches = icons.filter(
    ({ group: g, name, zh }) =>
      (group === '全部' || g === group) &&
      (!query || [name, zh, g, ...(tags[name] ?? [])].some((word) => word?.toLowerCase().includes(query))),
  )
  status.textContent = matches.length
    ? '找到 ' + matches.length + ' 个图标'
    : '暂无匹配。可以试试英文名称或其他分类。'
  results.replaceChildren()
  for (const { name, zh } of matches.slice(0, visible)) {
    const btn = document.createElement('button')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    for (const [tag, attrs] of nodes[name]) {
      const el = document.createElementNS(svg.namespaceURI, tag)
      for (const [attr, value] of Object.entries(attrs)) el.setAttribute(attr, value)
      svg.append(el)
    }
    const caption = document.createElement('small')
    caption.textContent = name
    btn.append(svg, zh || '', caption)
    btn.title = ':icon[' + name + ']'
    btn.onclick = () => copy(name)
    results.append(btn)
  }
  $('#more').hidden = matches.length <= visible
}
search.oninput = () => {
  visible = 72
  render()
}
$('#more').onclick = () => {
  visible += 72
  render()
}
render()
