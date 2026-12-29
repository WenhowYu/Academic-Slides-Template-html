import { parseFragment, serializeOuter } from 'parse5'
import { componentFile, escape } from './common.mjs'

// Inline a self-contained SVG with isolated IDs. Keep presentation attributes, reject
// active content, and scope common style rules to this instance of the artwork.
export function vector({ src, steps, alt }, prefix) {
  const text = componentFile(src, '.svg')
  const svg = parseFragment(text).childNodes.find((el) => el.tagName === 'svg')
  if (!svg || !Array.isArray(steps) || !steps.length) throw Error('vector 需要 SVG 文件与非空 steps')
  const ids = new Map()
  const attr = (el, key) => el.attrs.find((a) => a.name === key)
  function walk(el, fn) {
    if (!el.tagName) return
    fn(el)
    for (const child of el.childNodes) walk(child, fn)
  }
  const fail = (msg) => {
    throw Error(src + ' · ' + msg)
  }
  walk(svg, (el) => {
    if (
      el.namespaceURI !== 'http://www.w3.org/2000/svg' ||
      /^(script|foreignobject|iframe|a|animate.*|set|discard)$/i.test(el.tagName)
    )
      fail('请使用无脚本、无外部链接的静态 SVG')
    const id = attr(el, 'id')?.value
    if (id) {
      if (ids.has(id)) fail('重复的 SVG id ' + id)
      ids.set(id, el)
    }
  })
  const local = (value) =>
    value.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi, (_, target) => {
      if (!target.startsWith('#') || !ids.has(target.slice(1))) fail('外部或无效的 SVG 资源 ' + target)
      return 'url(#' + prefix + target.slice(1) + ')'
    })
  walk(svg, (el) => {
    for (const a of el.attrs) {
      if (/^on/i.test(a.name)) fail('不支持 SVG 事件属性')
      if (a.name === 'href') {
        if (a.value.startsWith('#') && ids.has(a.value.slice(1))) a.value = '#' + prefix + a.value.slice(1)
        else if (!/^data:image\/(png|jpeg|webp);base64,/i.test(a.value))
          fail('不支持外链资源 ' + a.value.slice(0, 50))
      }
      if (a.name === 'id') a.value = prefix + a.value
      if (a.name === 'style' && /@import/i.test(a.value)) fail('请内嵌样式')
      a.value = local(a.value)
    }
    if (el.tagName === 'style') {
      for (const child of el.childNodes) {
        if (child.nodeName !== '#text' || /[@<>]/.test(child.value)) fail('请将复杂样式转为行内属性')
        const css = local(child.value).replace(
          /([^{}]+)\{/g,
          (_, selector) =>
            selector.replace(/#([\w-]+)/g, (tok, key) => (ids.has(key) ? '#' + prefix + key : tok)) + '{',
        )
        child.value = `@scope ([data-vector="${prefix}"]) { ${css} }`
      }
    }
  })
  if (!attr(svg, 'viewBox')) {
    const size = ['width', 'height'].map((key) => Number.parseFloat(attr(svg, key)?.value))
    if (!size.every((n) => n > 0)) fail('需要 viewBox 或固定宽高')
    svg.attrs.push({ name: 'viewBox', value: '0 0 ' + size.join(' ') })
  }
  svg.attrs = svg.attrs.filter((a) => !['width', 'height'].includes(a.name))
  svg.attrs.push({ name: 'role', value: 'img' }, { name: 'aria-label', value: alt || src })
  const controls = steps
    .map((step, i) => {
      if (!Array.isArray(step) || step.length !== 2) fail('每一步写成 [id, 标签]')
      const [id, label] = step
      if (!ids.has(id) || ids.get(id) === svg) fail('图中找不到可高亮的 id ' + id)
      const node = ids.get(id)
      if (attr(node, 'data-focus')) fail('步骤重复 ' + id)
      node.attrs.push({ name: 'data-focus', value: String(i) })
      return `<button type="button" data-step="${i}"><span>${i + 1}</span> ${escape(label)}</button>`
    })
    .join('')
  return `<div class="vector" data-vector="${prefix}">
 <div class="art">${serializeOuter(svg)}</div>
 <div class="phases"><button type="button" data-step="-1" aria-label="Reset">↺</button>${controls}</div>
 ${steps.map(() => '<i class="fragment vector-step" aria-hidden="true"></i>').join('')}
 </div>`
}
