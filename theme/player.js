/* This script also runs from file://. It never fetches a deck or a font from the network. */
;(() => {
  const $ = (selector, root = document) => root.querySelector(selector)
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector))
  const slides = all('.slides > .sheet')
  const zh = document.documentElement.lang.startsWith('zh')
  const t = (en, cn) => (zh ? cn : en)
  const pad = (n) => String(n).padStart(2, '0')
  const clamp = (n) => Math.max(0, Math.min(slides.length - 1, n))
  function resolvePage(hash) {
    const name = hash.slice(1)
    if (!name) return 0
    if (/^\d+$/.test(name)) return clamp(Number(name) - 1)
    return Math.max(
      0,
      slides.findIndex((slide) => slide.id === name),
    )
  }
  const fromHash = () => resolvePage(location.hash)
  let speaker, clock, started, timer, lastPage
  const page = () => Reveal.getIndices().h

  function updateChart(chart) {
    const input = $('input', chart)
    const x = Number(input?.value || 0)
    const rows = all('.datum', chart)
    const values = rows.map((r) => Number(r.dataset.base) + x * Number(r.dataset.rate))
    const max = Math.max(...values, 1)
    const best = (chart.dataset.best === 'min' ? Math.min : Math.max)(...values)
    if (input) $('.slider output', chart).textContent = x
    rows.forEach((r, i) => {
      r.classList.toggle('best', Math.abs(values[i] - best) < 1e-8)
      $('i', r).style.width = Math.max(0, (values[i] / max) * 100) + '%'
      $('output', r).textContent = values[i].toFixed(Number(chart.dataset.digits)) + chart.dataset.unit
    })
  }
  function prepareFigures() {
    for (const chart of all('.chart')) {
      updateChart(chart)
      $('input', chart)?.addEventListener('pointerup', (event) => event.target.blur())
      chart.addEventListener('input', () => {
        updateChart(chart)
        syncSpeaker()
      })
    }
    return window.installScenes?.(t)
  }
  if (document.body.classList.contains('editor')) {
    window.prepareFigures = prepareFigures
    return
  }
  const scenes = prepareFigures()
  if (document.body.classList.contains('guide')) return
  if (new URLSearchParams(location.search).has('paper')) {
    document.documentElement.classList.add('printing')
    window.ready = true
    return
  }

  function still(origin, doc = document) {
    const copy = origin.cloneNode(true)
    copy.removeAttribute('hidden')
    copy.removeAttribute('id')
    copy.removeAttribute('style')
    copy.removeAttribute('aria-hidden')
    copy.inert = true
    for (const video of all('video', copy)) {
      const image = doc.createElement('img')
      if (video.poster) image.src = video.poster
      image.style.cssText = video.style.cssText
      video.replaceWith(image)
    }
    const sourceCanvases = all('.space3d canvas', origin)
    all('.space3d canvas', copy).forEach((canvas, i) =>
      canvas.getContext('2d').drawImage(sourceCanvases[i], 0, 0),
    )
    return copy
  }
  function syncVideos() {
    const current = slides[page()]
    for (const video of all('.slides video[data-autoplay]')) {
      if (!current.contains(video) || grid.open) {
        video.pause()
        continue
      }
      video.muted = true
      if (video.paused) video.play().catch(() => {})
    }
  }
  const grid = document.createElement('dialog')
  grid.className = 'gallery'
  document.body.append(grid)
  grid.addEventListener('close', () => {
    grid.replaceChildren()
    syncVideos()
  })
  function toggleGrid() {
    if (grid.open) return grid.close()
    const header = document.createElement('div')
    header.className = 'gallery-top'
    header.innerHTML =
      '<span>' +
      t('Slide overview', '幻灯片总览') +
      '</span><button type="button" aria-label="Close">×</button>'
    $('button', header).onclick = () => grid.close()
    grid.append(header)
    slides.forEach((origin, i) => {
      const button = document.createElement('button')
      button.className = 'thumbnail'
      button.innerHTML = '<div class="frame"></div><span></span>'
      $('.frame', button).append(still(origin))
      button.lastElementChild.textContent =
        pad(i + 1) + '   ' + $('h1', origin).innerText.replaceAll('\n', ' ')
      if (i === page()) button.setAttribute('aria-current', 'true')
      button.onclick = () => {
        grid.close()
        if (i !== page()) Reveal.slide(i, 0, -1)
      }
      grid.append(button)
    })
    grid.showModal()
    const active = $('[aria-current="true"].thumbnail', grid)
    active.focus()
    active.scrollIntoView({ block: 'center' })
    syncVideos()
  }

  // Only unlinked content figures open in the in-page viewer.
  const viewer = document.createElement('dialog')
  viewer.className = 'viewer'
  viewer.innerHTML = '<button type="button" aria-label="Close">×</button><img alt="">'
  document.body.append(viewer)
  const enlarged = $('img', viewer)
  document.addEventListener('click', (event) => {
    const img = event.target.closest('.slides .copy img, .slides figure img')
    if (!img || img.closest('a,button')) return
    enlarged.src = img.currentSrc || img.src
    enlarged.alt = img.alt
    viewer.showModal()
  })
  viewer.onclick = (event) => {
    if (event.target !== enlarged) return viewer.close()
    const rect = enlarged.getBoundingClientRect()
    enlarged.style.transformOrigin =
      ((event.clientX - rect.left) / rect.width) * 100 +
      '% ' +
      ((event.clientY - rect.top) / rect.height) * 100 +
      '%'
    enlarged.classList.toggle('zoomed')
  }
  viewer.addEventListener('close', () => {
    enlarged.removeAttribute('src')
    enlarged.classList.remove('zoomed')
  })
  const guide = document.body.dataset.guide
  const rehearsal = window.installRehearsal?.({ slides, page, t })
  function practice(stop = false) {
    if (!rehearsal) return
    if (!speaker || speaker.closed) openSpeaker()
    if (!speaker || speaker.closed) return
    rehearsal.command(stop)
    if (stop) speaker.focus()
  }
  function openPlanner() {
    window.open('versions.html', '_blank', 'noopener')
  }
  const bar = document.createElement('div')
  bar.className = 'tools'
  const actions = [
    ['prev', '←', t('Previous', '上一步')],
    ['page', '', 'Go'],
    ['next', '→', t('Next', '下一步')],
    ['grid', '▦', t('Overview', '总览') + ' (O)'],
    ['laser', 'P', t('Laser', '激光笔') + ' (P)'],
    ['draw', '✎', t('Annotate', '批注') + ' (D)'],
    ['theme', 'T', t('Theme', '主题') + ' (T)'],
    ...(rehearsal?.planner ? [['versions', 'V', t('Durations', '时长与排练') + ' (V)']] : []),
    ...(rehearsal ? [['practice', 'R', t('Rehearse / pause', '排练 / 暂停') + ' (R)']] : []),
    ['speaker', 'S', t('Speaker', '演讲者视图') + ' (S)'],
    ['full', '⛶', t('Fullscreen', '全屏') + ' (F)'],
    ['help', '?', t('Help', '快捷键')],
  ]
  bar.innerHTML = actions
    .map(
      ([key, text, title]) =>
        '<button type="button" data-key="' +
        key +
        '" title="' +
        title +
        '" aria-label="' +
        title +
        '">' +
        text +
        '</button>',
    )
    .join('')
  document.body.append(bar)
  const qa = window.installQA({ slides, t, page })
  const search = qa.attach(document)
  const alternate = rehearsal?.alternate
  function language() {
    if (alternate)
      window.open(alternate.url + (slides[page()].id ? '#' + slides[page()].id : ''), '_blank', 'noopener')
  }
  if (alternate) {
    const lang = document.createElement('button')
    lang.textContent = alternate.lang.startsWith('en') ? 'EN' : '中'
    lang.title = t('Other language (I)', '切换语言 (I)')
    lang.onclick = () => {
      lang.blur()
      language()
    }
    bar.append(lang)
  }
  const dialog = document.createElement('dialog')
  dialog.innerHTML =
    '<button type="button" class="close" aria-label="Close">×</button><h2>' +
    t('Presenter shortcuts', '放映快捷键') +
    '</h2>' +
    [
      ['← → / Space', t('Previous & next step', '上一步与下一步')],
      ['Home / End', t('First & last slide', '首页与末页')],
      ['O / Esc', t('Slide overview', '幻灯片总览')],
      ['Q / U', t('Search / return', '答疑搜索 / 原位返回')],
      ...(alternate ? [['I', t('Other language', '另开另一语言版')]] : []),
      ['S', t('Speaker notes & timer', '演讲者视图与计时器')],
      ...(rehearsal?.planner ? [['V', t('Duration planner', '时长与逐页计划')]] : []),
      ...(rehearsal
        ? [
            ['R', t('Start, pause or resume', '开始、暂停或继续排练')],
            ['Shift + R', t('Finish rehearsal', '结束并查看统计')],
          ]
        : []),
      ['T', t('Choose theme', '切换主题')],
      ['P / D / E', t('Laser, pen, eraser', '激光笔、画笔、橡皮')],
      ['Z / Y / C', t('Undo, redo, clear ink', '撤销、重做、清页')],
      ['Esc', t('Exit drawing', '退出批注模式')],
      ['F', t('Fullscreen', '切换全屏')],
      ['G', t('Jump to page', '按页码跳转')],
      ['B', t('Black screen', '暂时黑屏')],
      ...(guide ? [['L', t('Layout examples', '查看并复制版式')]] : []),
      ['?', t('Shortcuts', '快捷键')],
    ]
      .map(([key, label]) => '<p><kbd>' + key + '</kbd>' + label + '</p>')
      .join('')
  document.body.append(dialog)
  $('.close', dialog).onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  const features = window.installFeatures({ slides, page, t, syncSpeaker })
  function tools(e) {
    if (document.body.dataset.mode && e?.clientY > 60) return
    bar.classList.add('show')
    clearTimeout(timer)
    timer = setTimeout(() => bar.classList.remove('show'), 1800)
  }
  window.addEventListener('pointermove', tools)
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') tools()
  })
  async function act(key) {
    if (dialog.open) {
      dialog.close()
      return
    }
    if (['laser', 'draw', 'theme'].includes(key)) return features.act(key)
    if (key === 'prev') Reveal.prev()
    if (key === 'next') Reveal.next()
    if (key === 'grid') toggleGrid()
    if (key === 'versions') openPlanner()
    if (key === 'practice') practice()
    if (key === 'speaker') openSpeaker()
    if (key === 'help') dialog.showModal()
    if (key === 'page') {
      const target = prompt(t('Go to slide', '跳转到第几页') + ' (1–' + slides.length + ')', page() + 1)
      if (target && /^\d+$/.test(target)) Reveal.slide(clamp(Number(target) - 1))
    }
    if (key === 'full') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        alert(t('Use the browser fullscreen command.', '请使用浏览器菜单进入全屏。'))
      }
    }
  }
  bar.onclick = (e) => {
    const button = e.target.closest('button')
    if (button) {
      button.blur()
      act(button.dataset.key)
    }
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (search.handle(e)) return
      if (
        !document.querySelector('dialog[open]') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.target.matches('input,select,textarea,[contenteditable]') &&
        !Reveal.isPaused()
      ) {
        const action = { q: search.open, u: qa.back, i: alternate && language }[e.key.toLowerCase()]
        if (action) {
          e.preventDefault()
          e.stopImmediatePropagation()
          if (!e.repeat) action()
          return
        }
      }
      if (
        !viewer.open &&
        !dialog.open &&
        !grid.open &&
        !e.target.matches('input,textarea,select,[contenteditable]') &&
        features.key(e)
      )
        return
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.target.matches('input,textarea,select,[contenteditable]')) {
        if (e.key === 'Escape') {
          e.target.blur()
          e.stopImmediatePropagation()
        }
        return
      }
      if (viewer.open) {
        e.stopImmediatePropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          viewer.close()
        }
        return
      }
      if (guide && e.key.toLowerCase() === 'l' && !grid.open && !dialog.open) {
        e.preventDefault()
        e.stopImmediatePropagation()
        window.open(guide, '_blank', 'noopener')
        return
      }
      if (
        rehearsal &&
        !grid.open &&
        !dialog.open &&
        !Reveal.isPaused() &&
        (e.key.toLowerCase() === 'r' || (rehearsal.planner && e.key.toLowerCase() === 'v'))
      ) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!e.repeat) {
          if (e.key.toLowerCase() === 'v') openPlanner()
          else practice(e.shiftKey)
        }
        return
      }
      const key = { s: 'speaker', o: 'grid', f: 'full', g: 'page', '?': 'help' }[e.key.toLowerCase()]
      if (grid.open) {
        e.stopImmediatePropagation()
        if (key === 'grid' || e.key === 'Escape') {
          e.preventDefault()
          grid.close()
          return
        }
        const n = getComputedStyle(grid).gridTemplateColumns.split(' ').length
        const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: n, ArrowUp: -n }[e.key]
        if (offset) {
          e.preventDefault()
          const buttons = all('.thumbnail', grid)
          buttons[clamp(buttons.indexOf(document.activeElement) + offset)].focus()
        }
        return
      }
      if (e.key === 'Escape' && !dialog.open && !document.fullscreenElement && !Reveal.isPaused()) {
        e.preventDefault()
        e.stopImmediatePropagation()
        toggleGrid()
        return
      }
      if (dialog.open || key) {
        e.stopImmediatePropagation()
        if (key || e.key === 'Escape') {
          e.preventDefault()
          act(key)
        }
      }
    },
    true,
  )
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (!a || Reveal.isOverview()) return
    const href = a.getAttribute('href') || ''
    if (href.startsWith('#')) {
      e.preventDefault()
      Reveal.slide(resolvePage(href), 0, -1)
      a.blur()
    }
  })
  window.addEventListener('hashchange', () => {
    if (page() !== fromHash()) Reveal.slide(fromHash(), 0, -1)
  })
  function update() {
    const number = page() + 1
    if (lastPage !== number) {
      lastPage = number
      rehearsal?.enter()
      syncVideos()
      const anchor = slides[page()].id || number
      try {
        history.replaceState(null, '', '#' + anchor)
      } catch {
        location.hash = anchor
      }
      $('[data-key=page]', bar).textContent = pad(number) + ' / ' + pad(slides.length)
    }
    scenes?.()
    features.update()
    syncSpeaker()
  }

  // Opening a blank child lets the presenter work without a local web server.
  function openSpeaker() {
    if (speaker && !speaker.closed) {
      speaker.focus()
      return
    }
    speaker = window.open('', '_blank', 'popup,width=1180,height=800')
    if (!speaker) {
      alert(t('Allow pop-ups to open speaker view.', '请允许此页面弹出新窗口。'))
      return
    }
    const doc = speaker.document
    doc.title = t('Presenter', '演讲者视图') + ' · ' + document.title
    doc.documentElement.lang = document.documentElement.lang
    for (const el of all('link[rel=stylesheet], style', document.head)) doc.head.append(el.cloneNode(true))
    doc.body.className = 'presenter ' + document.body.className
    doc.body.style.cssText = document.body.style.cssText
    doc.body.innerHTML =
      '<div class="top"><strong></strong><button id="reset" title="Reset">00:00</button><button id="back">←</button><button id="forward">→</button></div>' +
      '<div class="views"><div><small>' +
      t('CURRENT', '当前页') +
      '</small><div id="now" class="frame"></div></div>' +
      '<div><small>' +
      t('UP NEXT', '下一页') +
      '</small><div id="next" class="frame"></div></div></div><article></article>'
    rehearsal?.attach(doc)
    const speakerSearch = qa.attach(doc)
    $('#back', doc).onclick = () => Reveal.prev()
    $('#forward', doc).onclick = () => Reveal.next()
    $('#reset', doc).onclick = () => {
      started = Date.now()
      tick()
    }
    doc.addEventListener('keydown', (e) => {
      if (speakerSearch.handle(e)) return
      if (e.target.matches('input,textarea,select,[contenteditable]')) return
      if (doc.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.toLowerCase() === 'q') {
        e.preventDefault()
        speakerSearch.open()
        return
      }
      if (e.key.toLowerCase() === 'u') {
        e.preventDefault()
        qa.back()
        return
      }
      if (rehearsal && e.key.toLowerCase() === 'r') {
        e.preventDefault()
        if (!e.repeat) practice(e.shiftKey)
        return
      }
      if (e.key === ' ' && e.target.matches('button:focus-visible')) return
      if (['ArrowLeft', 'PageUp', 'ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault()
        if (['ArrowLeft', 'PageUp'].includes(e.key)) Reveal.prev()
        else Reveal.next()
      }
    })
    clearInterval(clock)
    started = Date.now()
    function tick() {
      if (!speaker || speaker.closed) {
        clearInterval(clock)
        return
      }
      rehearsal?.tick(Date.now() - started)
      const seconds = Math.floor((Date.now() - started) / 1000)
      $('#reset', doc).textContent = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
    }
    clock = setInterval(tick, 500)
    syncSpeaker()
  }
  function syncSpeaker() {
    if (!speaker || speaker.closed) return
    const doc = speaker.document
    doc.body.dataset.theme = document.body.dataset.theme
    doc.body.style.cssText = document.body.style.cssText
    const index = page()
    $('.top strong', doc).textContent = pad(index + 1) + ' / ' + pad(slides.length)
    ;['#now', '#next'].forEach((name, i) => {
      const frame = $(name, doc),
        origin = slides[index + i]
      frame.replaceChildren()
      if (!origin) return
      frame.append(still(origin, doc))
    })
    const notes = $('article', doc)
    notes.innerHTML = $('.notes', slides[index])?.innerHTML || t('No speaker notes', '本页没有讲稿')
    notes.scrollTop = 0
  }
  window.addEventListener('pagehide', () => {
    if (speaker && !speaker.closed) speaker.close()
  })
  const initialPage = fromHash()
  Reveal.initialize({
    width: 1600,
    height: 900,
    margin: 0,
    minScale: 0.05,
    maxScale: 5,
    center: false,
    controls: false,
    progress: false,
    hash: false,
    history: false,
    help: false,
    respondToHashChanges: false,
    transition: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'fade',
    transitionSpeed: 'fast',
    backgroundTransition: 'none',
    slideNumber: false,
    disableLayout: false,
    keyboardCondition: (event) => !event.target.matches('input,textarea,select,[contenteditable]'),
    viewDistance: 3,
    embedded: false,
    touch: true,
    overview: false,
    autoPlayMedia: false,
  }).then(() => {
    Reveal.slide(initialPage, 0, -1)
    for (const name of ['slidechanged', 'fragmentshown', 'fragmenthidden']) Reveal.on(name, update)
    update()
    window.ready = true
  })
})()
