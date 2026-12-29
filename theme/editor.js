import { formatting } from './format.js'
// The server renders the same sheets as the player. Only spans with a proven
// source location participate in editing. Never serialize the canvas to disk.
const $ = (id) => document.getElementById(id)
const canvas = $('canvas'),
  notes = $('notes'),
  strip = $('strip'),
  dialog = $('changes')
const token = document.querySelector('meta[name=edit-token]').content
const shortcut = /Mac|iPad|iPhone/.test(navigator.platform) ? '⌘ S' : 'Ctrl S'
document.querySelector('.shortcut').textContent = shortcut
const help = '选中文字调样式 · 拖动图片移动，拖四角缩放'
const drafts = new Map(),
  mirrors = new Map(),
  undo = [],
  redo = []
let model,
  pages,
  current = 0,
  busy = false,
  active,
  timer
function remember(op) {
  undo.push(op)
  redo.length = 0
}
const layout = formatting({
  status,
  remember,
  commit: () => {
    if (active) finish(false, true)
  },
})
function count() {
  return drafts.size + layout.count
}
function node(tag, text) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  return el
}
function notify(text, error = false) {
  clearTimeout(timer)
  $('message').textContent = text
  $('message').hidden = false
  $('message').classList.toggle('error', error)
  timer = setTimeout(() => ($('message').hidden = true), error ? 6500 : 4200)
}
async function request(path, payload) {
  const options = { headers: { 'x-slides-edit': token } }
  if (payload) {
    options.headers['Content-Type'] = 'application/json'
    options.method = 'POST'
    options.body = JSON.stringify(payload)
  }
  let response
  try {
    response = await fetch('/_edit/' + path, options)
  } catch {
    throw Error('暂时无法连接本地预览。请保持终端运行，可先复制修改。')
  }
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
function fit() {
  const area = canvas.parentElement
  canvas.style.width = Math.min(area.clientWidth, (area.clientHeight * 16) / 9) + 'px'
  checkSize()
  layout.sync()
}
function checkSize() {
  if (!pages?.[current]) return
  const page = pages[current].slide,
    box = page.getBoundingClientRect()
  const top = page.querySelector('header')?.getBoundingClientRect().bottom || box.top
  const bottom = page.querySelector('.takeaway,.source,footer')?.getBoundingClientRect().top || box.bottom
  const overflow = [...page.querySelectorAll('[data-edit-id]')].some((el) => {
    const r = el.getBoundingClientRect()
    return (
      r.right > box.right + 1 ||
      r.left < box.left - 1 ||
      r.bottom > box.bottom + 1 ||
      r.top < box.top - 1 ||
      (el.closest('.body') && (r.top < top - 1 || r.bottom > bottom + 1))
    )
  })
  const pics = [...page.querySelectorAll('.paper img[data-format]')].map((el) => el.getBoundingClientRect())
  const crosses = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
  const outside = pics.some(
    (r) =>
      r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1,
  )
  const collision = pics.some(
    (r, i) =>
      pics.slice(i + 1).some((other) => crosses(r, other)) ||
      [...page.querySelectorAll('[data-edit-id]')].some((el) =>
        [...el.getClientRects()].some((line) => crosses(r, line)),
      ),
  )
  $('overflow').textContent = overflow
    ? '文字可能溢出'
    : outside
      ? '图片超出画布'
      : collision
        ? '图片可能遮挡其他内容'
        : ''
}
new ResizeObserver(fit).observe(canvas.parentElement)
function status() {
  requestAnimationFrame(checkSize)
  const dirty = count()
  $('save').disabled = $('review').disabled = busy || !dirty
  $('review').textContent = dirty ? dirty + ' 处修改' : '已同步'
  $('undo').disabled =
    busy || (!undo.length && !layout.pending && (!active || active.before === value(active.id)))
  $('redo').disabled = busy || !redo.length
  $('language').disabled = $('length').disabled = busy
  $('confirm').disabled = $('discard').disabled = busy
  $('save').firstChild.textContent = busy ? '保存中…' : '保存'
  for (const { button, note } of pages || [])
    button.classList.toggle(
      'modified',
      Boolean(button.querySelector('.dirty,.layout-dirty') || note.querySelector('.dirty')),
    )
}
function value(id) {
  return drafts.get(id) ?? model.fields[id].value
}
function setText(id, text, skip, effects = active?.effects) {
  const dirty = text !== model.fields[id].value
  if (dirty) drafts.set(id, text)
  else drafts.delete(id)
  for (const el of mirrors.get(id)) {
    layout.inline.write(el, text, effects)
    if (el !== skip && el.textContent !== text) el.textContent = text
    el.classList.toggle('dirty', dirty)
  }
  status()
}
function finish(cancel = false, keepFocus = false) {
  if (!active) return
  const { id, before, el, page, effects } = active
  active = null
  let after = cancel ? before : el.textContent.trim()
  if (!after) {
    after = before
    notify('已还原空白文字。需要删除整个段落时，请编辑源稿。', true)
  }
  setText(id, after, undefined, effects)
  const edits = Array.from(effects, ([item, old]) => ({ item, before: old, after: item.value }))
  if (before !== after) remember({ id, before, after, page, edits })
  else if (edits.length) layout.inline.restore(edits, true)
  if (keepFocus) active = { id, el, page, before: after, effects: new Map() }
  else $('hint').textContent = helpText()
  status()
}
function helpText() {
  return document.body.classList.contains('marked') ? help : '单击文字即可修改 · ' + shortcut + ' 保存'
}
function description(id) {
  const f = model.fields[id]
  const refs = pages.flatMap(({ slide, note }, i) =>
    [slide, note].some((n) => n.querySelector('[data-edit-id="' + id + '"]')) ? [i + 1] : [],
  )
  const linked =
    refs.length > 1 ? ' · 联动第 ' + refs.slice(0, 6).join('、') + (refs.length > 6 ? ' 等' : '') + ' 页' : ''
  return (
    f.label +
    linked +
    (f.lang === 'shared' && new Set(model.versions.map((v) => v.lang)).size > 1 ? ' · 中英文共用' : '') +
    ' · ' +
    f.file
  )
}
function bind(el, editable) {
  const id = el.dataset.editId
  if (!mirrors.has(id)) mirrors.set(id, [])
  mirrors.get(id).push(el)
  if (!editable) return
  el.setAttribute('contenteditable', 'plaintext-only')
  if (!el.isContentEditable) el.contentEditable = 'true'
  el.setAttribute('role', 'textbox')
  el.spellcheck = false
  el.setAttribute('aria-label', model.fields[id].label)
  el.title = model.fields[id].label
  el.addEventListener('focus', () => {
    layout.focus(el)
    active = { id, el, before: value(id), page: current, effects: new Map() }
    $('hint').textContent = description(id)
  })
  el.addEventListener('blur', () => {
    if (active?.el === el) finish()
  })
  el.addEventListener('input', () => setText(id, el.textContent, el))
  el.addEventListener('beforeinput', (e) => {
    if (['insertParagraph', 'insertLineBreak'].includes(e.inputType)) e.preventDefault()
  })
  el.addEventListener('paste', (e) => {
    e.preventDefault()
    const plain = e.clipboardData.getData('text/plain').replace(/[\n\r\t]+/g, ' ')
    if (plain) document.execCommand('insertText', false, plain)
  })
}
function step(back) {
  if (busy) return
  active?.el.blur()
  layout.finish()
  const op = (back ? undo : redo).pop()
  if (!op) return
  ;(back ? redo : undo).push(op)
  show(op.page)
  if (op.layout) layout.restore(op, back ? op.before : op.after)
  else {
    if (!op.inline) setText(op.id, back ? op.before : op.after)
    if (op.edits) layout.inline.restore(op.edits, back)
  }
  status()
}
function show(index) {
  if (!pages?.[index]) return
  active?.el.blur()
  current = index
  for (const [i, { slide, button, note }] of pages.entries()) {
    slide.hidden = note.hidden = i !== current
    button.setAttribute('aria-current', String(i === current))
  }
  layout.show(index)
  const page = model.pages[index]
  $('file').textContent = page.source.split(' 第 ')[0]
  $('file').title = page.source
  $('position').textContent = index + 1 + ' / ' + pages.length
  $('prev').disabled = index === 0
  $('next').disabled = index + 1 === pages.length
  pages[index].button.scrollIntoView({ block: 'nearest' })
  $('hint').textContent = helpText()
  const link = '?deck=' + encodeURIComponent(model.preview) + '#' + page.id
  history.replaceState(null, '', '/edit' + link)
  $('show').href = '/' + model.preview + '#' + page.id
  requestAnimationFrame(fit)
}
function selectors() {
  const versions = model.versions,
    v = versions.find((v) => v.preview === model.preview)
  const languages = [...new Set(versions.map((v) => v.lang))]
  $('language').replaceChildren(
    ...languages.map((l) => new Option(l.startsWith('zh') ? '中文' : l === 'en' ? 'English' : l, l)),
  )
  $('language').value = v.lang
  $('length').replaceChildren(
    ...versions
      .filter((o) => o.lang === v.lang)
      .map((o) => new Option(o.minutes ? o.minutes + ' 分钟' : '完整报告', o.preview)),
  )
  $('length').value = v.preview
}
function apply(data, anchor) {
  model = data
  drafts.clear()
  mirrors.clear()
  undo.length = redo.length = 0
  $('loading').hidden = true
  $('total').textContent = data.pages.length + ' 页'
  document.title = '图文微调 · ' + data.title
  selectors()
  document.documentElement.lang = $('language').value
  for (const root of [canvas, strip, notes]) {
    root.replaceChildren()
    if (root !== notes) {
      root.dataset.theme = data.theme
      root.lang = $('language').value
      root.style.setProperty('--accent', data.accent || '')
    }
  }
  pages = data.pages.map(({ html }, i) => {
    const holder = node('template')
    holder.innerHTML = html
    const slide = holder.content.firstElementChild
    slide.removeAttribute('id')
    const note = node('div'),
      aside = slide.querySelector('.notes')
    if (aside) {
      note.append(...aside.childNodes)
      aside.remove()
    }
    if (!note.textContent.trim()) {
      note.textContent = '本页没有备注'
      note.className = 'empty'
    }
    for (const el of slide.querySelectorAll('a,button,input,video')) el.tabIndex = -1
    const button = node('button'),
      frame = node('div')
    button.setAttribute('aria-label', '第 ' + (i + 1) + ' 页')
    frame.className = 'frame'
    frame.inert = true
    frame.append(slide.cloneNode(true))
    button.append(node('b', String(i + 1).padStart(2, '0')), frame)
    button.onclick = () => show(i)
    strip.append(button)
    canvas.append(slide)
    notes.append(note)
    return { slide, note, button }
  })
  for (const root of [canvas, strip, notes])
    for (const el of root.querySelectorAll('[data-edit-id]')) bind(el, root !== strip)
  layout.setup(pages, model)
  window.prepareFigures?.()
  const index = data.pages.findIndex((p) => p.id === anchor)
  show(index >= 0 ? index : /^\d+$/.test(anchor) && pages[Number(anchor) - 1] ? Number(anchor) - 1 : 0)
  status()
  document.fonts.ready.then(fit)
}
function differences() {
  return [
    ...Array.from(drafts, ([id, text]) => [description(id), model.fields[id].value, text]),
    ...layout.describe(),
  ]
}
function review(problem = '') {
  active?.el.blur()
  layout.finish()
  if (!count()) return
  $('details').textContent =
    problem || '排版应用到当前语言的各个时长版本。共用文字保持联动。保存前会自动备份源稿。'
  $('details').classList.toggle('error', Boolean(problem))
  $('differences').replaceChildren(
    ...differences().map(([label, before, after]) => {
      const block = node('section')
      block.append(node('small', label), node('del', before), node('ins', after))
      return block
    }),
  )
  if (!dialog.open) dialog.showModal()
}
function lock(on) {
  busy = on
  canvas.inert = notes.inert = strip.inert = $('formatBar').inert = $('imageBox').inert = on
  status()
}
async function save() {
  if (busy) return
  active?.el.blur()
  layout.finish()
  if (!count()) return
  const anchor = model.pages[current].id
  const selected = layout.key
  lock(true)
  try {
    const result = await request('save', {
      preview: model.preview,
      revision: model.revision,
      changes: Object.fromEntries(drafts),
      formats: layout.payload(),
    })
    dialog.close()
    apply(result.model, anchor)
    layout.resume(selected)
    notify('已保存 ' + result.count + ' 处修改，预览已更新。原稿已备份到 .slide-history。')
  } catch (error) {
    review(error.message)
  } finally {
    lock(false)
  }
}
async function load(deck, anchor) {
  lock(true)
  try {
    apply(await request('model?deck=' + encodeURIComponent(deck), null), anchor)
  } catch (e) {
    if (model) {
      selectors()
      notify(e.message, true)
    } else $('loading').textContent = e.message
  } finally {
    lock(false)
  }
}
function switchVersion(event) {
  if (count()) {
    selectors()
    review('请先保存或放弃当前修改，再切换语言或时长。')
    return
  }
  const prev = model.versions.find((v) => v.preview === model.preview)
  const found = model.versions.find((v) => v.lang === $('language').value && v.minutes === prev.minutes)
  load(event.target === $('language') ? found.preview : $('length').value, model.pages[current].id)
}
$('language').onchange = $('length').onchange = switchVersion
$('save').onclick = $('confirm').onclick = save
$('undo').onclick = () => step(true)
$('redo').onclick = () => step(false)
$('prev').onclick = () => show(current - 1)
$('next').onclick = () => show(current + 1)
$('review').onclick = () => review()
$('close').onclick = () => dialog.close()
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      differences()
        .map(([label, before, after]) => label + '\n' + before + ' → ' + after)
        .join('\n\n'),
    )
    $('copy').textContent = '已复制'
    setTimeout(() => ($('copy').textContent = '复制修改'), 1800)
  } catch {
    $('details').textContent = '浏览器未允许复制。请直接选中下方文字复制。'
  }
}
$('discard').onclick = () => {
  if (!confirm('放弃所有未保存的文字和排版修改？')) return
  for (const id of [...drafts.keys()]) setText(id, model.fields[id].value)
  layout.discard()
  undo.length = redo.length = 0
  status()
  dialog.close()
}
$('marks').onclick = () => {
  $('marks').setAttribute('aria-pressed', String(document.body.classList.toggle('marked')))
  $('hint').textContent = helpText()
}
$('toggleNotes').onclick = () => {
  notes.hidden = !notes.hidden
  $('toggleNotes').setAttribute('aria-expanded', String(!notes.hidden))
}
$('show').onclick = (e) => {
  if (busy || count()) {
    e.preventDefault()
    if (!busy) review('请先保存修改，再打开放映。')
  }
}
for (const root of [canvas, notes]) {
  root.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('a,button')) e.preventDefault()
    },
    true,
  )
  root.addEventListener('drop', (e) => e.preventDefault())
}
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return
  const key = e.key.toLowerCase()
  if (e.metaKey || e.ctrlKey) {
    if (
      !busy &&
      !dialog.open &&
      !e.altKey &&
      ['b', 'i', 'u'].includes(key) &&
      (active || layout.inline.active)
    ) {
      e.preventDefault()
      if (!layout.inline.shortcut(key)) notify('先选中需要设置样式的文字。')
      return
    }
    if (key === 's') {
      e.preventDefault()
      save()
    } else if (!dialog.open && (key === 'z' || key === 'y')) {
      e.preventDefault()
      step(key === 'z' && !e.shiftKey)
    }
    return
  }
  if (busy || dialog.open || !model) return
  if (active) {
    if (key === 'escape' || key === 'enter') {
      e.preventDefault()
      const el = active.el
      finish(key === 'escape')
      el.blur()
    }
    return
  }
  if (layout.keyboard(e)) {
    e.preventDefault()
    return
  }
  if (e.target.matches('select,input')) return
  if (key === 'arrowleft' || key === 'arrowright') show(current + (key === 'arrowleft' ? -1 : 1))
})
window.addEventListener('beforeunload', (e) => {
  if (count()) {
    e.preventDefault()
    e.returnValue = ''
  }
})
document.body.classList.add('marked')
load(new URLSearchParams(location.search).get('deck') || 'index.html', location.hash.slice(1))
