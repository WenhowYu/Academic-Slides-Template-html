import { inlineSelection, runSummary } from './selection.js'
import { sameRuns } from './runs.js'
// Layout uses slide units, independent of the zoom of the editor or projector.
const $ = (id) => document.getElementById(id)
const box = $('imageBox'),
  bar = $('formatBar'),
  picker = $('imagePicker')
const limits = (n, min, max) => Math.max(min, Math.min(max, Math.round(n)))
const defaults = { x: 0, y: 0, scale: 100 }
const equal = (a, b) =>
  sameRuns(a.runs, b.runs) && ['x', 'y', 'scale', 'size', 'color'].every((k) => a[k] === b[k])
const rect = (el) => el.getBoundingClientRect()
const labels = {
  H1: '标题',
  H2: '小标题',
  H3: '小标题',
  LI: '列表项',
  P: '段落',
  TH: '表头',
  TD: '单元格',
  A: '链接',
  STRONG: '粗体',
  EM: '强调',
  FIGCAPTION: '图注',
}
function hex(el) {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.fillStyle = getComputedStyle(el).color
  return /^#[a-f0-9]{6}$/i.test(ctx.fillStyle) ? ctx.fillStyle : '#162e2b'
}
function normalize(style) {
  return Object.fromEntries(Object.entries(style).filter(([k, v]) => v !== defaults[k]))
}
function summary(style, item) {
  const { image } = item
  if (!Object.keys(style).length) return '版式默认'
  return image
    ? 'X ' + (style.x || 0) + ' px · Y ' + (style.y || 0) + ' px · ' + (style.scale || 100) + '%'
    : [style.size ? style.size + ' px' : '默认字号', style.color || '主题颜色', runSummary(item, style)]
        .filter(Boolean)
        .join(' · ')
}
export function formatting({ status, remember, commit }) {
  const changes = new Map()
  let pages = [],
    current,
    selected,
    gesture,
    initial,
    refreshId
  const inline = inlineSelection({ sync, update, remember, status, commit })
  function setup(views, model) {
    select(null)
    changes.clear()
    pages = views.map(({ slide, button }, index) => {
      const objects = new Map()
      for (const el of slide.querySelectorAll('[data-format]')) {
        const key = el.dataset.format
        const image = el.tagName === 'IMG'
        const thumb = button.querySelector('[data-format="' + key + '"]')
        const original = model.pages[index].styles[key] || {}
        const label = image
          ? el.alt || el.getAttribute('src').split('/').pop()
          : labels[el.tagName] || { label: '页眉', takeaway: '页尾提示', source: '来源' }[key] || '文字'
        const item = {
          el,
          thumb,
          key,
          image,
          index,
          label,
          original,
          base: el.getAttribute('style') || '',
          value: original,
        }
        objects.set(key, item)
        inline.register(item)
        paint(item)
        if (image) {
          el.draggable = false
          el.tabIndex = 0
          el.title = '拖动图片移动 · 拖四角等比缩放 · 方向键微调'
          el.addEventListener('pointerdown', (e) => start(e, item))
          el.addEventListener('focus', () => select(item))
          el.addEventListener('load', sync)
        }
      }
      return { objects, slide }
    })
  }
  function show(index) {
    select(null)
    current = pages[index]
    const imgs = [...current.objects.values()].filter((v) => v.image)
    picker.hidden = !imgs.length
    picker.replaceChildren(
      new Option('本页图片 (' + imgs.length + ')', ''),
      ...imgs.map((i, n) => new Option(n + 1 + ' · ' + i.label, i.key)),
    )
    picker.value = ''
  }
  function paint(item) {
    const v = item.value
    for (const el of [item.el, item.thumb]) {
      if (!el) continue
      el.style.cssText = item.base
      if (item.image) {
        if (Object.keys(v).length) {
          el.style.translate = (v.x || 0) + 'px ' + (v.y || 0) + 'px'
          el.style.scale = (v.scale || 100) / 100
          el.style.transformOrigin = 'center'
        }
      } else {
        if (v.size) el.style.fontSize = v.size + 'px'
        if (v.color) el.style.color = v.color
      }
    }
    inline.paint(item)
  }
  function update(item, value) {
    item.value = normalize(value)
    const key = item.index + ':' + item.key
    if (equal(item.original, item.value)) changes.delete(key)
    else changes.set(key, item)
    item.thumb?.classList.toggle('layout-dirty', changes.has(key))
    paint(item)
    if (selected === item) sync()
    cancelAnimationFrame(refreshId)
    refreshId = requestAnimationFrame(status)
  }
  function record(item, before) {
    if (!equal(before, item.value))
      remember({ layout: true, page: item.index, key: item.key, before, after: item.value })
    status()
  }
  function finish() {
    inline.finish()
    if (gesture) end(false)
    if (!initial) return
    const { item, before } = initial
    initial = null
    record(item, before)
  }
  function apply(value, live = false) {
    if (!selected) return
    const before = selected.value
    if (live) initial ??= { item: selected, before }
    update(selected, value)
    if (!live) record(selected, before)
    else status()
  }
  function select(item) {
    if (selected !== item) {
      finish()
      inline.clear()
    }
    selected?.el.classList.remove('picked')
    selected = item
    selected?.el.classList.add('picked')
    picker.value = item?.image ? item.key : ''
    $('imageTools').hidden = !item?.image
    $('textTools').hidden = !!item?.image
    for (const input of $('textTools').querySelectorAll('button,input')) input.disabled = !item
    sync()
  }
  function sync() {
    const item = selected
    box.hidden = !item?.image
    $('resetFormat').disabled = !item || !Object.keys(item.value).length
    const field = (name, value) => {
      const input = $(name)
      if ((!initial && !inline.pending) || document.activeElement !== input) input.value = value
    }
    if (!item?.image) {
      const span = inline.toolbarState()
      const el = span?.element || item?.el
      $('textKind').textContent = span ? '选中 ' + span.length + ' 字' : item?.label || '文字'
      $('resetFormat').disabled = span ? !span.hasStyle : !item?.value.size && !item?.value.color
      $('resetFormat').title = span ? '清除选中文字的样式' : '恢复整个文字块的默认字号和颜色'
      const color = span?.first.color ?? (el ? hex(el) : '#162e2b')
      field('fontSize', span?.first.size ?? (el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : ''))
      field('fontColor', color)
      field('hexColor', span && !span.mixedColor ? color.toUpperCase() : '')
      for (const b of bar.querySelectorAll('[data-color]'))
        b.setAttribute('aria-pressed', String(!!span && !span.mixedColor && b.dataset.color === color))
      return
    }
    const v = { ...defaults, ...item.value }
    field('imageX', v.x)
    field('imageY', v.y)
    field('imageScale', v.scale)
    const r = rect(item.el),
      parent = rect(box.parentNode),
      bounds = rect(current.slide)
    const x = Math.max(r.left, bounds.left),
      y = Math.max(r.top, bounds.top)
    Object.assign(box.style, {
      left: x - parent.left + 'px',
      top: y - parent.top + 'px',
      width: Math.max(0, Math.min(r.right, bounds.right) - x) + 'px',
      height: Math.max(0, Math.min(r.bottom, bounds.bottom) - y) + 'px',
    })
  }
  // Base center and size before this object's translation/scale. The four
  // handles project the pointer onto the diagonal from the opposite corner.
  function geometry(item) {
    const r = rect(item.el),
      s = rect(current.slide),
      k = s.width / 1600
    const { x, y, scale } = { ...defaults, ...item.value }
    return {
      k,
      x,
      y,
      scale,
      cx: (r.left + r.width / 2 - s.left) / k - x,
      cy: (r.top + r.height / 2 - s.top) / k - y,
      w: ((r.width / k) * 100) / scale,
      h: ((r.height / k) * 100) / scale,
    }
  }
  function bound(g, x, y, scale) {
    const bg = selected.key === 'background'
    const cap = bg ? 400 : Math.max(g.scale, Math.floor(100 * Math.min(1600 / g.w, 900 / g.h)))
    scale = limits(scale, 5, Math.min(cap, 400))
    const offset = (d, c, n, total) => {
      const half = (n * scale) / 200
      const edge = bg ? Math.min(half, 32) - half : Math.min(half, total / 2)
      return limits(d, Math.ceil(Math.max(-total, edge - c)), Math.floor(Math.min(total, total - edge - c)))
    }
    return { x: offset(x, g.cx, g.w, 1600), y: offset(y, g.cy, g.h, 900), scale }
  }
  function start(e, item, corner) {
    if (!item || e.button !== 0 || gesture || !e.isPrimary) return
    e.preventDefault()
    document.activeElement?.blur()
    select(item)
    const g = geometry(item)
    if (!g.w || !g.h) return
    gesture = {
      g,
      item,
      corner,
      id: e.pointerId,
      before: item.value,
      left: e.clientX,
      top: e.clientY,
      target: e.currentTarget,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    document.body.style.setProperty(
      '--move-cursor',
      corner ? getComputedStyle(e.currentTarget).cursor : 'grabbing',
    )
    document.body.classList.add('moving')
  }
  function move(e) {
    if (!gesture || gesture.id !== e.pointerId) return
    const { g, item, corner, left, top } = gesture
    const dx = (e.clientX - left) / g.k,
      dy = (e.clientY - top) / g.k
    if (!corner) return update(item, bound(g, g.x + dx, g.y + dy, g.scale))
    const sx = corner.endsWith('e') ? 1 : -1,
      sy = corner.startsWith('s') ? 1 : -1
    const change = (100 * (sx * dx * g.w + sy * dy * g.h)) / (g.w * g.w + g.h * g.h)
    const scale = bound(g, g.x, g.y, g.scale + change).scale
    const factor = (scale - g.scale) / 200
    update(item, bound(g, g.x + sx * g.w * factor, g.y + sy * g.h * factor, scale))
  }
  function end(cancel) {
    if (!gesture) return
    const { item, before, target, id } = gesture
    gesture = null
    document.body.classList.remove('moving')
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
    if (cancel) update(item, before)
    else record(item, before)
  }
  document.addEventListener('pointermove', move)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    document.addEventListener(name, (e) => {
      if (gesture?.id === e.pointerId) end(name !== 'pointerup')
    })
  for (const handle of box.children) handle.onpointerdown = (e) => start(e, selected, handle.dataset.corner)
  $('canvas').addEventListener('pointerdown', (e) => {
    if (!e.target.closest('img[data-format],[contenteditable]')) select(null)
  })
  picker.onchange = () => select(current.objects.get(picker.value))
  function setNumber(key, n, live = false) {
    if (!selected) return
    if (key === 'size' && inline.active) return inline.apply({ size: limits(n, 8, 240) }, live)
    if (key === 'size') apply({ ...selected.value, size: limits(n, 8, 240) }, live)
    else {
      const v = { ...defaults, ...selected.value, [key]: n }
      apply(bound(geometry(selected), v.x, v.y, v.scale), live)
    }
  }
  function input(id, get) {
    const el = $(id)
    el.oninput = () => {
      if (selected && el.value && el.validity.valid) get(el.value)
    }
    el.onchange = el.onblur = () => {
      finish()
      sync()
    }
    el.onkeydown = (e) => {
      if (e.key === 'Escape') {
        inline.finish(true)
        if (initial) update(initial.item, initial.before)
        initial = null
        sync()
        e.stopPropagation()
      }
      if (e.key === 'Enter' || e.key === 'Escape') el.blur()
    }
  }
  for (const [id, key] of Object.entries({ fontSize: 'size', imageX: 'x', imageY: 'y', imageScale: 'scale' }))
    input(id, (v) => setNumber(key, Number(v), true))
  function setColor(color, live) {
    if (/^#?[0-9a-f]{6}$/i.test(color))
      inline.apply({ color: '#' + color.replace('#', '').toLowerCase() }, live)
  }
  input('fontColor', (v) => setColor(v, true))
  input('hexColor', (v) => setColor(v, true))
  for (const b of bar.querySelectorAll('[data-color]')) {
    b.style.setProperty('--swatch', b.dataset.color)
    b.onclick = () => setColor(b.dataset.color, false)
  }
  $('smaller').onclick = () => setNumber('size', Number($('fontSize').value) - 1)
  $('larger').onclick = () => setNumber('size', Number($('fontSize').value) + 1)
  $('resetFormat').onclick = () =>
    inline.active ? inline.apply(null) : apply(selected.value.runs ? { runs: selected.value.runs } : {})
  $('centerImage').onclick = () => {
    const g = geometry(selected)
    apply(bound(g, 800 - g.cx, 450 - g.cy, g.scale))
  }
  function keyboard(e) {
    if (!selected || e.target.matches('select,input,[contenteditable]')) return false
    if (e.key === 'Escape') {
      if (gesture) end(true)
      else select(null)
      return true
    }
    if (!selected.image || !e.key.startsWith('Arrow')) return false
    const step = e.shiftKey ? 10 : 1
    const g = geometry(selected)
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    apply(bound(g, g.x + dx, g.y + dy, g.scale))
    return true
  }
  function describe() {
    return Array.from(changes.values(), (item) => [
      '第 ' + (item.index + 1) + ' 页 · ' + item.label + ' · ' + (item.image ? '图片位置与大小' : '文字样式'),
      summary(item.original, item),
      summary(item.value, item),
    ])
  }
  function payload() {
    const out = {}
    for (const item of changes.values()) (out[item.index] ??= {})[item.key] = item.value
    return out
  }
  function discard() {
    select(null)
    for (const item of changes.values()) update(item, item.original)
  }
  function restore(op, value) {
    const item = pages[op.page].objects.get(op.key)
    select(item)
    update(item, value)
  }
  select(null)
  return {
    inline,
    setup,
    show,
    sync,
    keyboard,
    describe,
    payload,
    discard,
    restore,
    finish,
    get count() {
      return changes.size
    },
    get pending() {
      return !!initial || !!gesture || inline.pending
    },
    focus(el) {
      select(current?.objects.get(el.closest('[data-format]')?.dataset.format))
    },
    get key() {
      return selected?.key
    },
    resume(key) {
      if (key) select(current.objects.get(key))
    },
  }
}
