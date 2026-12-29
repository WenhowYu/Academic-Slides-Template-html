// Presentation-only controls. All state is scoped to this tab.
window.installFeatures = ({ slides, page, t, syncSpeaker }) => {
  const { body } = document
  const current = () => slides[page()]
  const list = (root, selector) => Array.from(root.querySelectorAll(selector))
  const pressed = (button, on) => button.setAttribute('aria-pressed', String(on))
  // Zoom in the SVG's coordinates, including nested transforms and translated groups.
  const originalView = new WeakMap()
  function focusView(figure, target) {
    const svg = figure.querySelector('.art > svg')
    if (!originalView.has(svg)) originalView.set(svg, svg.getAttribute('viewBox'))
    let zoom = figure.querySelector('[data-zoom]')
    if (!zoom) {
      zoom = document.createElement('button')
      zoom.type = 'button'
      zoom.dataset.zoom = ''
      zoom.textContent = t('Zoom', '放大')
      zoom.onclick = () => {
        zoom.blur()
        pressed(zoom, zoom.getAttribute('aria-pressed') !== 'true')
        updateVectors()
        syncSpeaker()
      }
      figure.querySelector('.phases').append(zoom)
    }
    zoom.disabled = !target
    if (!target) pressed(zoom, false)
    const enabled = zoom.getAttribute('aria-pressed') === 'true'
    figure.classList.toggle('magnified', enabled)
    zoom.textContent = enabled ? t('Fit', '缩回') : t('Zoom', '放大')
    svg.setAttribute('viewBox', originalView.get(svg))
    if (!enabled || !target.getScreenCTM) return
    const base = svg.getScreenCTM(),
      child = target.getScreenCTM()
    if (!base || !child) return
    const transform = base.inverse().multiply(child)
    const { x, y, width, height } = target.getBBox()
    const pts = [
      new DOMPoint(x, y),
      new DOMPoint(x + width, y),
      new DOMPoint(x + width, y + height),
      new DOMPoint(x, y + height),
    ].map((pt) => pt.matrixTransform(transform))
    const xs = pts.map((p) => p.x),
      ys = pts.map((p) => p.y)
    const left = Math.min(...xs),
      top = Math.min(...ys)
    const w = Math.max(...xs) - left,
      h = Math.max(...ys) - top
    const pad = Math.max(w, h) * 0.08
    if (pad > 0) svg.setAttribute('viewBox', [left - pad, top - pad, w + 2 * pad, h + 2 * pad].join(' '))
  }
  function updateVectors() {
    for (const figure of list(current(), '.vector')) {
      const markers = list(figure, '.vector-step')
      const selected = markers.findLastIndex((marker) => marker.classList.contains('visible'))
      const target = figure.querySelector('[data-focus="' + selected + '"]')
      focusView(figure, target)
      for (const node of list(figure, '[data-focus]')) {
        node.classList.toggle('dim', !!target && !node.contains(target) && !target.contains(node))
      }
      for (const button of list(figure, '[data-step]'))
        pressed(button, Number(button.dataset.step) === selected)
    }
  }
  document.addEventListener('click', (event) => {
    const target = event.target.closest('.legend [data-toggle],.vector [data-step],.vector [data-focus]')
    if (!target || !current().contains(target)) return
    target.blur()
    const plot = target.closest('.plot')
    if (plot) {
      const active = target.getAttribute('aria-pressed') === 'true'
      if (active && list(plot, 'button[aria-pressed=true]').length === 1) return
      pressed(target, !active)
      plot.querySelector('[data-series="' + target.dataset.toggle + '"]').classList.toggle('off', active)
      syncSpeaker()
      return
    }
    const steps = list(target.closest('.vector'), '.vector-step')
    const index = Number(target.dataset.step ?? target.dataset.focus)
    const start = Number(steps[Math.max(index, 0)].dataset.fragmentIndex)
    Reveal.navigateFragment(index < 0 ? start - 1 : start)
    updateVectors()
  })

  const themes = [
    ['light', t('Jade', '松绿雅白')],
    ['cobalt', t('Cobalt', '瑞士钴蓝')],
    ['paper', t('Paper', '典雅书卷')],
    ['slate', t('Slate', '极简瑞士')],
    ['sage', t('Sage', '莫兰迪青')],
    ['oxford', t('Oxford', '学院藏青')],
    ['dark', t('Obsidian', '曜石暖铜')],
    ['ocean', t('Ocean', '深海极光')],
  ]
  const original = body.dataset.theme,
    accent = body.style.getPropertyValue('--accent')
  const menu = document.createElement('dialog')
  menu.className = 'theme-menu'
  menu.innerHTML =
    '<h2>' +
    t('Theme', '切换主题') +
    '</h2><div class="theme-grid">' +
    themes
      .map(
        ([key, label]) =>
          '<button type="button" data-choice="' +
          key +
          '"><i data-theme="' +
          key +
          '"></i><span>' +
          label +
          '</span><small>' +
          key +
          '</small></button>',
      )
      .join('') +
    '</div><p>' +
    t('For this session only. Slide overrides take priority.', '仅本次放映有效。指定了主题的单页保持原样。') +
    '</p>'
  body.append(menu)
  menu.onclick = (e) => {
    const item = e.target.closest('button')
    if (item) {
      body.dataset.theme = item.dataset.choice
      body.style.setProperty('--accent', body.dataset.theme === original ? accent : '')
      syncSpeaker()
    }
    if (item || e.target === menu) menu.close()
  }
  function showThemes() {
    if (menu.open) return menu.close()
    for (const item of list(menu, 'button')) pressed(item, item.dataset.choice === body.dataset.theme)
    menu.showModal()
    menu.querySelector('[aria-pressed=true]').focus()
  }

  // Keep completed paths in the slide's own coordinate space. Undo snapshots
  // share immutable path nodes, so moving through history never resamples ink.
  const states = new WeakMap()
  const svgTag = (name) => document.createElementNS('http://www.w3.org/2000/svg', name)
  const colors = [
    ['#f9444e', t('Red', '红色')],
    ['#1182ff', t('Blue', '蓝色')],
    ['#f5bb24', t('Gold', '金色')],
    ['#1fad79', t('Green', '绿色')],
  ]
  let mode = '',
    color = colors[0][0],
    thickness = 5,
    stroke
  const dot = document.createElement('div')
  dot.className = 'laser-dot'
  dot.hidden = true
  const tray = document.createElement('div')
  tray.className = 'ink-tools'
  tray.hidden = true
  const actions = [
    ['laser', 'P', t('Laser', '激光')],
    ['draw', 'D', t('Pen', '画笔')],
    ['erase', 'E', t('Eraser', '橡皮')],
    ['width', '', t('Width', '笔宽')],
    ['undo', 'Z', t('Undo', '撤销')],
    ['redo', 'Y', t('Redo', '重做')],
    ['clear', 'C', t('Clear page', '清页')],
    ['exit', 'Esc', t('Done', '退出')],
  ]
  tray.innerHTML = actions
    .map(
      ([key, shortcut, label]) =>
        (key === 'width'
          ? colors
              .map(
                ([value, name]) =>
                  '<button type="button" data-color="' +
                  value +
                  '" style="--swatch:' +
                  value +
                  '" aria-label="' +
                  name +
                  '" title="' +
                  name +
                  '"></button>',
              )
              .join('')
          : '') +
        '<button type="button" data-action="' +
        key +
        '" title="' +
        label +
        (shortcut ? ' (' + shortcut + ')' : '') +
        '">' +
        label +
        '</button>',
    )
    .join('')
  body.append(dot, tray)
  function refreshTray() {
    tray.hidden = !mode
    if (!mode) return
    const state = states.get(current())
    for (const btn of list(tray, 'button')) {
      const key = btn.dataset.action
      if (btn.dataset.color) pressed(btn, btn.dataset.color === color)
      if (['laser', 'draw', 'erase'].includes(key)) pressed(btn, key === mode)
      if (key === 'width') btn.textContent = thickness + ' px'
      if (key === 'undo') btn.disabled = !state?.past.length
      if (key === 'redo') btn.disabled = !state?.future.length
      if (key === 'clear') btn.disabled = !state?.svg.childElementCount
    }
  }
  function commit(state, before) {
    const paths = Array.from(state.svg.children)
    if (paths.length === before.length && paths.every((el, i) => el === before[i])) return
    state.past.push(before)
    if (state.past.length > 100) state.past.shift()
    state.future = []
    refreshTray()
    syncSpeaker()
  }
  function finish() {
    if (!stroke) return
    const { state, before, id } = stroke
    stroke = null
    if (state.svg.hasPointerCapture(id)) state.svg.releasePointerCapture(id)
    commit(state, before)
  }
  function makeLayer() {
    const slide = current()
    if (states.has(slide)) return
    const svg = svgTag('svg')
    svg.setAttribute('viewBox', '0 0 1600 900')
    svg.setAttribute('class', 'ink-layer')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('data-prevent-swipe', '')
    const state = { svg, past: [], future: [] }
    states.set(slide, state)
    slide.append(svg)
    function point(e) {
      const rect = svg.getBoundingClientRect()
      const x = ((e.clientX - rect.left) * 1600) / rect.width
      const y = ((e.clientY - rect.top) * 900) / rect.height
      return x.toFixed(1) + ' ' + y.toFixed(1)
    }
    function trace(e) {
      if (mode === 'laser') {
        dot.hidden = false
        dot.style.transform = 'translate(' + (e.clientX - 8.5) + 'px,' + (e.clientY - 8.5) + 'px)'
        return
      }
      if (!stroke || stroke.id !== e.pointerId || stroke.state !== state) return
      if (stroke.path) {
        stroke.d += ' L' + point(e)
        stroke.path.setAttribute('d', stroke.d)
      } else {
        const hit = document.elementFromPoint(e.clientX, e.clientY)
        if (hit?.parentElement === svg && hit.localName === 'path') hit.remove()
      }
    }
    svg.onpointerdown = (e) => {
      if (!mode || stroke || e.button !== 0) return
      e.preventDefault()
      svg.setPointerCapture(e.pointerId)
      if (mode !== 'laser') {
        stroke = { state, id: e.pointerId, before: Array.from(svg.children) }
        if (mode === 'draw') {
          const path = svgTag('path')
          for (const [key, value] of Object.entries({
            fill: 'none',
            stroke: color,
            'stroke-width': thickness,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          }))
            path.setAttribute(key, value)
          svg.append(path)
          stroke.path = path
          stroke.d = 'M' + point(e) + ' l0.1 0'
        }
      }
      trace(e)
    }
    svg.onpointermove = trace
    svg.onpointerleave = () => {
      dot.hidden = true
    }
    svg.onpointercancel =
      svg.onpointerup =
      svg.onlostpointercapture =
        (e) => {
          if (stroke?.id === e.pointerId) finish()
          if (e.pointerType !== 'mouse') dot.hidden = true
        }
  }
  function switchMode(next) {
    finish()
    mode = next
    dot.hidden = true
    if (mode) {
      body.dataset.mode = mode
      makeLayer()
    } else delete body.dataset.mode
    refreshTray()
  }
  function act(key) {
    if (key === 'theme') {
      showThemes()
      return
    }
    if (['laser', 'draw', 'erase', 'exit'].includes(key)) {
      switchMode(mode === key || key === 'exit' ? '' : key)
      return
    }
    finish()
    if (key === 'width') {
      thickness = thickness === 5 ? 9 : thickness === 9 ? 3 : 5
      switchMode('draw')
      return
    }
    const state = states.get(current())
    if (!state) return
    const { svg, past, future } = state
    const before = Array.from(svg.children)
    if (key === 'clear') {
      svg.replaceChildren()
      commit(state, before)
    } else {
      const [from, to] = key === 'undo' ? [past, future] : [future, past]
      if (!from.length) return
      to.push(before)
      svg.replaceChildren(...from.pop())
      refreshTray()
      syncSpeaker()
    }
  }
  tray.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    button.blur()
    if (button.dataset.color) {
      color = button.dataset.color
      switchMode('draw')
    } else act(button.dataset.action)
  }
  function key(e) {
    const name = e.key.toLowerCase()
    if (menu.open) {
      e.stopImmediatePropagation()
      if (name === 'escape' || name === 't') {
        e.preventDefault()
        menu.close()
      }
      return true
    }
    if (Reveal.isPaused() || e.altKey) return false
    const modified = e.metaKey || e.ctrlKey
    if (!mode && !modified && name === 'escape') {
      const zoom = current().querySelector('.magnified [data-zoom]')
      if (zoom) {
        e.preventDefault()
        e.stopImmediatePropagation()
        zoom.click()
        return true
      }
    }
    const action = modified
      ? mode && name === 'z'
        ? e.shiftKey
          ? 'redo'
          : 'undo'
        : null
      : { t: 'theme', p: 'laser', d: 'draw', e: 'erase' }[name] ||
        (mode && { z: 'undo', y: 'redo', c: 'clear', escape: 'exit' }[name])
    if (!action) return false
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) act(action)
    return true
  }
  let last
  function update() {
    if (current() !== last) {
      last = current()
      switchMode(mode)
    }
    updateVectors()
  }
  window.addEventListener('blur', () => {
    finish()
    dot.hidden = true
  })
  return { act, key, update }
}
