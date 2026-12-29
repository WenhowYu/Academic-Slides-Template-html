import { mark, portions, runCSS, sameRuns, spliceRuns, difference } from './runs.js'

const $ = (id) => document.getElementById(id)
const bar = $('formatBar'),
  canvas = $('canvas')
const names = { bold: '加粗', italic: '斜体', underline: '下划线' }
function offset(el, node, index) {
  const range = document.createRange()
  range.selectNodeContents(el)
  range.setEnd(node, index)
  return range.toString().length
}
function bounds(el, range) {
  if (!range || !range.intersectsNode(el)) return null
  const start = el.contains(range.startContainer) ? offset(el, range.startContainer, range.startOffset) : 0
  const end = el.contains(range.endContainer)
    ? offset(el, range.endContainer, range.endOffset)
    : el.textContent.length
  return { start, end }
}
function point(el, n) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (n <= node.length) return [node, n]
    n -= node.length
  }
  return [el, el.childNodes.length]
}
function domRange({ field, start, end }) {
  const range = document.createRange()
  range.setStart(...point(field.el, start))
  range.setEnd(...point(field.el, end))
  return range
}
function snapshot() {
  const s = window.getSelection()
  return s.rangeCount ? s.getRangeAt(0) : null
}
function withRuns(value, runs) {
  const next = { ...value }
  if (runs.length) next.runs = runs
  else delete next.runs
  return next
}
function render(field, el) {
  if (!el) return
  const { item, text, base } = field
  const parts = portions(item.value.runs, base, base + text.length)
  if (!parts.some((p) => runCSS(p))) {
    if (el.childElementCount || el.textContent !== text) el.textContent = text
    return
  }
  el.replaceChildren(
    ...parts.map((part) => {
      const value = text.slice(part.start - base, part.end - base),
        css = runCSS(part)
      if (!css) return document.createTextNode(value)
      const span = document.createElement('span')
      span.style.cssText = css
      span.textContent = value
      return span
    }),
  )
}
export function runSummary(item, value) {
  if (!value.runs?.length) return ''
  return value.runs
    .map((r) => {
      const snippet = item.fields
        .map((f) => {
          const { text, base } = value === item.original ? f.original : f
          return text.slice(Math.max(0, r.start - base), Math.max(0, r.end - base))
        })
        .join('')
      return (
        '「' +
        snippet.slice(0, 30) +
        (snippet.length > 30 ? '…' : '') +
        '」' +
        [
          r.color,
          r.size && r.size + ' px',
          ...Object.keys(names)
            .filter((k) => r[k])
            .map((k) => names[k]),
        ]
          .filter(Boolean)
          .join('、')
      )
    })
    .join(' · ')
}
export function inlineSelection({ sync, update, remember, status, commit }) {
  const fields = new WeakMap()
  let selection = [],
    pending,
    composing,
    toolbar = false,
    drag,
    multi = false
  const highlight = 'slide-selection'
  function register(item) {
    item.fields = []
    if (item.image) return
    const owned = (root) =>
      [...root.querySelectorAll('[data-edit-id][data-offset]')].filter(
        (el) => el.closest('[data-format]') === root,
      )
    const thumbnails = owned(item.thumb)
    for (const [n, el] of owned(item.el).entries()) {
      const field = { item, el, thumb: thumbnails[n], text: el.textContent, base: Number(el.dataset.offset) }
      field.original = { base: field.base, text: field.text }
      item.fields.push(field)
      fields.set(el, field)
      el.addEventListener('beforeinput', () => {
        field.input = bounds(el, snapshot())
      })
      el.addEventListener('compositionstart', () => {
        composing = el
      })
      el.addEventListener('compositionend', () => {
        composing = null
        queueMicrotask(() => {
          if (el.textContent === field.text) paint(item)
        })
      })
    }
  }
  function paint(item) {
    for (const field of item.fields) {
      const { el } = field
      if (composing !== el) {
        const caret = document.activeElement === el ? bounds(el, snapshot()) : null
        render(field, el)
        if (caret && document.activeElement === el) {
          const range = domRange({ field, ...caret })
          const s = getSelection()
          s.removeAllRanges()
          s.addRange(range)
        }
      }
      render(field, field.thumb)
    }
  }
  function write(el, text, effects) {
    const field = fields.get(el)
    if (!field || field.text === text) return
    const { item, base } = field
    const delta = text.length - field.text.length
    const { start, end, length } = difference(field.text, text, field.input)
    field.input = null
    const next = spliceRuns(item.value.runs, base + start, base + end, length)
    field.text = text
    for (const later of item.fields) if (later !== field && later.base > base) later.base += delta
    if (!sameRuns(item.value.runs, next)) {
      if (effects && !effects.has(item)) effects.set(item, item.value)
      update(item, withRuns(item.value, next))
    } else paint(item)
  }
  function draw() {
    if (!CSS.highlights) return
    CSS.highlights.delete(highlight)
    if (selection.length && (toolbar || selection.length > 1)) {
      CSS.highlights.set(highlight, new Highlight(...selection.map(domRange)))
    }
  }
  function clear() {
    multi = false
    if (!selection.length) return
    selection = []
    draw()
    sync()
  }
  function capture() {
    if (composing || multi) return
    const r = snapshot()
    if (
      toolbar &&
      (!canvas.contains(document.activeElement) ||
        !r ||
        r.collapsed ||
        !canvas.contains(r.commonAncestorContainer))
    )
      return
    if (!r || r.collapsed || !canvas.contains(r.commonAncestorContainer)) {
      clear()
      return
    }
    const selected = []
    const sheet = canvas.querySelector('.sheet:not([hidden])')
    if (!sheet) return
    for (const el of sheet.querySelectorAll('[data-offset]')) {
      const field = fields.get(el)
      if (!field) continue
      const interval = bounds(el, r)
      if (interval && interval.start < interval.end) selected.push({ field, ...interval })
    }
    selection = selected
    draw()
    sync()
  }
  function parts() {
    return selection.flatMap(({ field, start, end }) =>
      portions(field.item.value.runs, field.base + start, field.base + end),
    )
  }
  function finish(cancel = false) {
    if (!pending) return
    const before = pending
    pending = null
    const edits = []
    for (const [item, value] of before) {
      if (cancel) update(item, value)
      else if (!sameRuns(value.runs, item.value.runs)) edits.push({ item, before: value, after: item.value })
    }
    if (edits.length) remember({ inline: true, page: edits[0].item.index, edits })
    status()
  }
  function apply(patch, live = false) {
    if (!selection.length) return
    commit()
    if (!live) finish()
    pending ??= new Map()
    const byItem = new Map()
    for (const { field, start, end } of selection) {
      const { item, base } = field
      if (!pending.has(item)) pending.set(item, item.value)
      const runs = byItem.get(item) ?? item.value.runs
      byItem.set(item, mark(runs, base + start, base + end, patch))
    }
    for (const [item, runs] of byItem) update(item, withRuns(item.value, runs))
    draw()
    if (!live) finish()
    else status()
  }
  function toggle(key) {
    if (!selection.length) return
    apply({ [key]: !parts().every((p) => p[key]) })
  }
  function toolbarState() {
    const runs = parts()
    for (const b of bar.querySelectorAll('[data-mark]')) {
      const on = runs.filter((r) => r[b.dataset.mark]).length
      b.disabled = !selection.length
      b.setAttribute('aria-pressed', !on ? 'false' : on === runs.length ? 'true' : 'mixed')
    }
    for (const el of bar.querySelectorAll('#fontColor,#hexColor,[data-color]'))
      el.disabled = !selection.length
    if (!selection.length) return null
    const text = selection.map(({ field, start, end }) => field.text.slice(start, end)).join('')
    return {
      length: Array.from(text).length,
      first: runs[0],
      element: selection[0].field.item.el,
      hasStyle: runs.some((r) => runCSS(r)),
      mixedColor: new Set(runs.map((r) => r.color)).size > 1,
    }
  }
  for (const b of bar.querySelectorAll('[data-mark]')) b.onclick = () => toggle(b.dataset.mark)
  // Chrome limits native drags to a single contenteditable host. Extend a
  // drag into adjacent Markdown fields only within the same paragraph.
  const paragraph = 'h1,h2,h3,h4,h5,h6,p,li,td,th,figcaption,.eyebrow,.takeaway,.source'
  function atPointer(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-offset]')
    const field = fields.get(el)
    if (!field) return null
    const pos =
      document.caretPositionFromPoint?.(e.clientX, e.clientY) ??
      document.caretRangeFromPoint?.(e.clientX, e.clientY)
    const node = pos?.offsetNode ?? pos?.startContainer
    if (!node || !el.contains(node)) return null
    return { field, index: offset(el, node, pos.offset ?? pos.startOffset), block: el.closest(paragraph) }
  }
  canvas.addEventListener('pointerdown', (e) => {
    drag = e.button === 0 && e.pointerType === 'mouse' && !e.shiftKey ? atPointer(e) : null
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag?.block || !(e.buttons & 1)) return
    const end = atPointer(e)
    if (!end || end.block !== drag.block) return
    if (end.field === drag.field) {
      if (multi) {
        multi = false
        capture()
      }
      return
    }
    const els = [...drag.block.querySelectorAll('[data-offset]')].map((el) => fields.get(el)).filter(Boolean)
    const first = els.indexOf(drag.field),
      last = els.indexOf(end.field)
    const [a, b] = first < last ? [drag, end] : [end, drag]
    selection = els
      .slice(Math.min(first, last), Math.max(first, last) + 1)
      .map((field) => ({
        field,
        start: field === a.field ? a.index : 0,
        end: field === b.field ? b.index : field.text.length,
      }))
      .filter((r) => r.end > r.start)
    multi = true
    draw()
    sync()
  })
  for (const event of ['pointerup', 'pointercancel'])
    document.addEventListener(event, () => {
      drag = null
    })
  document.addEventListener('selectionchange', capture)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (bar.contains(e.target)) {
        capture()
        toolbar = true
        draw()
      } else {
        toolbar = false
        clear()
      }
    },
    true,
  )
  bar.addEventListener('mousedown', (e) => {
    if (
      selection.length &&
      e.target.closest('button') &&
      document.activeElement?.matches('[contenteditable]')
    ) {
      toolbar = false
      e.preventDefault()
      draw()
    }
  })
  document.addEventListener('focusin', (e) => {
    if (bar.contains(e.target)) {
      toolbar = true
      draw()
    } else if (canvas.contains(e.target)) {
      toolbar = false
      clear()
    }
  })
  canvas.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) {
      if (multi) clear()
      toolbar = false
      draw()
    }
  })
  canvas.addEventListener(
    'beforeinput',
    () => {
      toolbar = false
      clear()
    },
    true,
  )
  return {
    register,
    paint,
    write,
    clear,
    finish,
    apply,
    toolbarState,
    get active() {
      return !!selection.length
    },
    get pending() {
      return !!pending
    },
    shortcut(key) {
      const style = { b: 'bold', i: 'italic', u: 'underline' }[key]
      if (!style) return false
      capture()
      if (!selection.length) return false
      toggle(style)
      return true
    },
    restore(edits, back) {
      for (const { item, before, after } of edits) update(item, back ? before : after)
    },
  }
}
