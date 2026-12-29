// Orthographic projection keeps physical axis scales consistent. Static scenes
// redraw only after camera moves. Animation interpolates the supplied sample times.
window.installScenes = (t) => {
  const all = []
  for (const wrapper of document.querySelectorAll('.sheet .space3d')) {
    const data = JSON.parse(wrapper.querySelector('.geometry').textContent)
    const { points, path, vertices, triangles, scale, follow, seconds } = data
    const canvas = wrapper.querySelector('canvas'),
      ctx = canvas.getContext('2d')
    const get = (sel) => wrapper.querySelector(sel),
      slider = get('input'),
      play = get('[data-play]')
    const lo = [Infinity, Infinity, Infinity],
      hi = lo.map(() => -Infinity)
    function include(v) {
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], v[i])
        hi[i] = Math.max(hi[i], v[i])
      }
    }
    points.forEach(include)
    path.forEach(include)
    const model = vertices.map((v) => v.map((n) => n * scale))
    if (follow) {
      const extent = model.reduce((n, v) => Math.max(n, Math.hypot(...v)), 0)
      for (let i = 0; i < 3; i++) {
        lo[i] -= extent
        hi[i] += extent
      }
    } else model.forEach(include)
    const center = lo.map((s, i) => (s + hi[i]) / 2)
    const span = Math.max(...hi.map((n, i) => n - lo[i])) || 1
    const rad = Math.PI / 180
    const startTime = path[0]?.[3] || 0,
      delta = (path.at(-1)?.[3] ?? 0) - startTime
    let az,
      el,
      zoom,
      drag,
      frame = 0,
      elapsed = 0,
      prev = 0,
      playing = false
    const sub = (a, b) => a.map((n, i) => n - b[i])
    function draw() {
      const css = getComputedStyle(wrapper)
      const color = (name) => css.getPropertyValue('--' + name).trim()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const ca = Math.cos(az),
        sa = Math.sin(az),
        ce = Math.cos(el),
        se = Math.sin(el)
      const k = (zoom * 515) / span
      function project(v) {
        const [x, y, z] = sub(v, center)
        const depth = x * sa + y * ca
        return [960 + k * (ca * x - sa * y), 322 - k * (ce * z - se * depth), depth * ce + z * se]
      }
      function line(a, b, stroke, width) {
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
      }
      function ball(p, r, fill) {
        ctx.beginPath()
        ctx.arc(p[0], p[1], r, 0, 2 * Math.PI)
        ctx.fillStyle = fill
        ctx.fill()
      }
      const grid = color('rule'),
        ink = color('muted'),
        accent = color('accent')
      const floor = lo[2] - 0.03 * span
      const base = center.map((n) => n - span * 0.65)
      const point = (i, j) => project([base[0] + span * i * 0.13, base[1] + span * j * 0.13, floor])
      ctx.globalAlpha = 0.62
      for (let i = 0; i <= 10; i++) {
        line(point(0, i), point(10, i), grid, 1.5)
        line(point(i, 0), point(i, 10), grid, 1.5)
      }
      ctx.globalAlpha = 1
      const axes = [
        ['X', '#e27459'],
        ['Y', '#269b84'],
        ['Z', '#588aeb'],
      ]
      ctx.font = '500 28px Mono, sans-serif'
      ctx.textAlign = 'center'
      const zero = [143, 502]
      axes.forEach(([name, c], i) => {
        const v = Array.from(center)
        v[i] += 90 / k
        const [x, y] = project(v),
          dx = x - 960,
          dy = y - 322
        line(zero, [zero[0] + dx, zero[1] + dy], c, 5)
        ctx.fillStyle = c
        ctx.fillText(name, zero[0] + dx * 1.26, zero[1] + dy * 1.26 + 8)
      })
      const sorted = []
      for (const v of points) {
        const p = project(v)
        const hue = 207 - (45 * (v[2] - lo[2])) / span
        sorted.push({ z: p[2], p, c: 'hsl(' + hue + ' 58% 51%)' })
      }
      let pos = [0, 0, 0]
      if (path.length) {
        const time = startTime + delta * elapsed
        let idx = 1
        while (idx < path.length - 1 && path[idx][3] < time) idx++
        const a = path[idx - 1],
          b = path[idx],
          u = (time - a[3]) / (b[3] - a[3])
        pos = a.slice(0, 3).map((n, i) => n + (b[i] - n) * u)
        for (let i = 1; i < path.length; i++) {
          const from = project(path[i - 1]),
            to = project(path[i])
          sorted.push({ z: (from[2] + to[2]) / 2, line: [from, to], c: i < idx ? '#e67c3c' : ink })
        }
        const here = project(pos)
        sorted.push({ z: here[2], line: [project(a), here], c: '#e67c3c' })
        if (!follow || !model.length) sorted.push({ z: here[2], dot: here })
        get('output').textContent = 't = ' + time.toFixed(2)
        slider.value = Math.round(elapsed * 1000)
      }
      const screen = model.map((v) => project(follow ? v.map((n, i) => n + pos[i]) : v))
      for (const face of triangles) {
        const [a, b, c] = face.map((i) => screen[i])
        const x = sub(b, a),
          y = sub(c, a)
        x[2] *= k
        y[2] *= k
        const normal = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
        const intensity =
          Math.abs(normal[0] * 0.35 - normal[1] * 0.83 + normal[2] * 0.43) / (Math.hypot(...normal) || 1)
        sorted.push({
          z: (a[2] + b[2] + c[2]) / 3,
          face: [a, b, c],
          c: 'hsl(174 51% ' + (24 + 42 * intensity) + '%)',
        })
      }
      sorted.sort((a, b) => a.z - b.z)
      for (const item of sorted) {
        if (item.p) ball(item.p, points.length > 2500 ? 2.3 : 5, item.c)
        else if (item.dot) {
          ball(item.dot, 17, 'white')
          ball(item.dot, 13, '#eb752e')
        } else if (item.line) line(...item.line, item.c, 5)
        else {
          ctx.beginPath()
          item.face.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
          ctx.closePath()
          ctx.fillStyle = item.c
          ctx.fill()
          ctx.strokeStyle = item.c
          ctx.lineWidth = 1
          ctx.stroke()
        }
      }
      ball(zero, 6, accent)
    }
    function pause() {
      playing = false
      cancelAnimationFrame(frame)
      if (play) {
        play.textContent = '▶'
        play.setAttribute('aria-label', t('Play', '播放'))
      }
    }
    function animate(now) {
      if (!playing || !wrapper.closest('.sheet.present') || document.hidden || window.Reveal?.isPaused()) {
        pause()
        return
      }
      elapsed = Math.min(1, elapsed + (now - prev) / (seconds * 1000))
      prev = now
      draw()
      if (elapsed >= 1) pause()
      else frame = requestAnimationFrame(animate)
    }
    function reset() {
      pause()
      az = data.angle * rad
      el = data.elevation * rad
      zoom = 1.13
      elapsed = 0
      draw()
    }
    function magnify(factor) {
      zoom = Math.min(6, Math.max(0.2, zoom * factor))
      draw()
    }
    function button(sel, label, fn) {
      const b = get(sel)
      b.title = label
      b.setAttribute('aria-label', label)
      b.onclick = () => {
        b.blur()
        fn()
      }
    }
    button('[data-home]', t('Reset', '复位'), reset)
    button('[data-plus]', t('Zoom in', '放大'), () => magnify(1.2))
    button('[data-minus]', t('Zoom out', '缩小'), () => magnify(1 / 1.2))
    if (play) {
      play.onclick = () => {
        play.blur()
        if (playing) return pause()
        if (elapsed >= 1) elapsed = 0
        playing = true
        prev = performance.now()
        play.textContent = 'Ⅱ'
        play.setAttribute('aria-label', t('Pause', '暂停'))
        frame = requestAnimationFrame(animate)
      }
      slider.setAttribute('aria-label', t('Time', '时间'))
      slider.oninput = () => {
        pause()
        elapsed = Number(slider.value) / 1000
        draw()
      }
      slider.onpointerup = () => slider.blur()
    }
    get('.space-controls span').textContent =
      t('Drag to orbit', '拖动旋转') +
      '　' +
      [
        model.length && triangles.length + t(' faces', ' 面'),
        points.length && points.length + t(' points', ' 点'),
        path.length && path.length + t(' samples', ' 帧'),
      ]
        .filter(Boolean)
        .join(' · ')
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = [e.clientX, e.clientY, az, el]
    }
    canvas.onpointermove = (e) => {
      if (!drag) return
      az = drag[2] + (e.clientX - drag[0]) * 0.008
      el = Math.max(-1.55, Math.min(1.55, drag[3] + (e.clientY - drag[1]) * 0.008))
      draw()
    }
    canvas.onlostpointercapture = () => {
      drag = null
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      magnify(e.deltaY > 0 ? 0.91 : 1.1)
    }
    canvas.ondblclick = reset
    reset()
    all.push({ wrapper, draw, pause })
  }
  function update() {
    for (const item of all) {
      if (item.wrapper.closest('.sheet.present')) item.draw()
      else item.pause()
    }
  }
  if (all.length)
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] })
  return update
}
// Search only public slide content. Keep the original reveal step across
// multiple follow-up questions. Presenter mode opens the search in its own window.
window.installQA = ({ slides, t, page }) => {
  const labels = [
    t('All', '全部'),
    t('Appendix', '备份页'),
    t('Equations', '公式'),
    t('Experiments', '实验'),
    t('Papers', '论文'),
  ]
  const norm = (text) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
  const rows = slides.map((slide, i) => {
    const paper = slide.querySelector('.paper').cloneNode(true)
    paper.querySelectorAll('nav,footer,script,style,button').forEach((e) => e.remove())
    const text = Array.from(
      paper.querySelectorAll(
        'h1,h2,h3,p,li,table,annotation,.proof-step,.source,.takeaway,figcaption,.asset-caption,.eyebrow,svg text,[aria-label],img',
      ),
    )
      .map((n) => n.getAttribute('aria-label') || n.getAttribute('alt') || n.textContent)
      .join(' ')
    const title = paper.querySelector('h1').textContent.trim()
    const tags = slide.dataset.tags || ''
    const fields = norm([title, tags, slide.id, text].join(' '))
    const groups = [
      true,
      slide.hasAttribute('data-appendix'),
      !!slide.querySelector('.paper .katex'),
      !!slide.querySelector('.paper table,.paper .chart,.paper .plot,.paper .space3d,.paper .vector') ||
        /实验|结果|experiment|ablation|results/.test(fields),
      !!slide.querySelector('.paper .cite-index,.bib-list,.source a'),
    ]
    return { i, title, fields, groups, tags: norm(tags + ' ' + title + ' ' + slide.id) }
  })
  let origin
  const controls = new Set()
  function refresh() {
    for (const button of controls) {
      if (!button.isConnected) controls.delete(button)
      else button.hidden = !origin
    }
  }
  function back() {
    if (!origin) return
    const { h, f } = origin
    origin = null
    Reveal.slide(h, 0, f ?? -1)
    refresh()
  }
  function jump(row) {
    if (!origin) origin = Reveal.getIndices()
    Reveal.slide(row.i, 0, 9999)
    refresh()
  }
  function attach(doc) {
    const dialog = doc.createElement('dialog')
    dialog.className = 'search-panel'
    dialog.innerHTML =
      '<header><input type="search"><button type="button" aria-label="Close">×</button></header><nav></nav><div class="matches"></div><small>' +
      t('↑ ↓ Select · Enter Jump · U Return to original slide', '↑ ↓ 选择　Enter 跳转　U 返回提问前的页面') +
      '</small>'
    doc.body.append(dialog)
    const input = dialog.querySelector('input'),
      results = dialog.querySelector('.matches')
    input.placeholder = t('Search a title, tag, TeX or citation key', '搜索标题、关键词、公式或文献键')
    input.setAttribute('aria-label', input.placeholder)
    const search = doc.createElement('button'),
      ret = doc.createElement('button')
    search.textContent = 'Q'
    ret.textContent = '↩ U'
    search.title = t('Search slides', '答疑搜索')
    ret.title = t('Return to talk', '返回提问前')
    controls.add(ret)
    doc.querySelector(doc === document ? '.tools' : '.top').append(search, ret)
    refresh()
    let filter = 0,
      index = 0
    const chips = labels.map((name, i) => {
      const button = doc.createElement('button')
      button.textContent = name
      button.onclick = () => {
        filter = i
        render()
        input.focus()
      }
      dialog.querySelector('nav').append(button)
      return button
    })
    function select(n) {
      const buttons = Array.from(results.querySelectorAll('button'))
      if (!buttons.length) return
      index = (n + buttons.length) % buttons.length
      buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === index)))
      buttons[index].scrollIntoView({ block: 'nearest' })
    }
    function render() {
      chips.forEach((b, i) => b.setAttribute('aria-pressed', String(i === filter)))
      const terms = norm(input.value).split(' ').filter(Boolean)
      const score = (r) => terms.reduce((sum, k) => sum + (r.tags.includes(k) ? 3 : 0), r.groups[1] ? 1 : 0)
      const hits = rows
        .filter((r) => r.groups[filter] && terms.every((k) => r.fields.includes(k)))
        .sort((a, b) => score(b) - score(a))
      results.replaceChildren()
      if (!hits.length) results.textContent = t('No matching slides', '没有匹配页，试试更短的关键词')
      for (const row of hits) {
        const button = doc.createElement('button')
        const info = doc.createElement('small')
        info.textContent =
          String(row.i + 1).padStart(2, '0') +
          '　' +
          labels
            .slice(1)
            .filter((_, i) => row.groups[i + 1])
            .join(' · ')
        button.append(info, row.title)
        button.onclick = () => {
          dialog.close()
          jump(row)
        }
        results.append(button)
      }
      select(0)
    }
    function open() {
      if (doc.querySelector('dialog[open]')) return
      search.blur()
      dialog.showModal()
      input.value = ''
      filter = 0
      render()
      input.focus()
    }
    search.onclick = open
    ret.onclick = () => {
      ret.blur()
      back()
    }
    input.oninput = render
    dialog.querySelector('header button').onclick = () => dialog.close()
    function handle(e) {
      if (!dialog.open) return false
      e.stopImmediatePropagation()
      if (e.isComposing) return true
      if (e.key === 'Escape') {
        e.preventDefault()
        dialog.close()
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        select(index + (e.key === 'ArrowUp' ? -1 : 1))
      }
      if (e.key === 'Enter' && e.target === input) {
        e.preventDefault()
        results.querySelector('[aria-current=true]')?.click()
      }
      return true
    }
    return { open, handle }
  }
  return { attach, back }
}
