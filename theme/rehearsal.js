// Loaded only in the private presenter build. The presentation tab owns the
// clock. Repainting speaker views (fragments, theme, ink) never starts a visit.
window.installRehearsal = ({ slides, page, t }) => {
  const config = JSON.parse(document.querySelector('script#timing').textContent)
  const { minutes, mainCount, plan, chapters, project, slug } = config
  const storageKey =
    'research-slides:practice:v1:' +
    JSON.stringify([project, slug, document.title, location.protocol === 'file:' ? location.pathname : ''])
  const pad = (n) => String(n).padStart(2, '0')
  const clock = (ms) => {
    const n = Math.max(0, Math.floor(Math.abs(ms) / 1000))
    return pad(Math.floor(n / 60)) + ':' + pad(n % 60)
  }
  const signed = (ms) => (ms >= 1000 ? '+' : ms <= -1000 ? '−' : '') + clock(ms)
  const total = (items, key) => items.reduce((sum, row) => sum + row[key], 0)
  const target = minutes ? minutes * 60000 : 0
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const template = slides.map((slide, i) => ({
    id: slide.id || '',
    n: i < mainCount ? pad(i + 1) : 'A' + pad(i + 1 - mainCount),
    title: slide.querySelector('h1').textContent.trim(),
    chapter: chapters[i] || t('Opening', '开场'),
    appendix: i >= mainCount,
    planned: plan[i] * 1000,
  }))
  const signature = (rows) =>
    JSON.stringify(rows.map((row) => [row.id, row.title, row.planned, row.appendix]))
  const activeSignature = signature(template)
  let doc,
    run,
    selected,
    section = 'pages',
    persistent = true
  let rows = [],
    position = -1,
    stamp = 0,
    running = false
  const get = (id) => doc.getElementById(id)
  function readHistory() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (!Array.isArray(data)) throw Error()
      return data.filter((row) => Array.isArray(row.pages) && row.pages.length > 0).slice(0, 20)
    } catch {
      persistent = false
      return []
    }
  }
  let history = readHistory()
  function writeHistory() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(history))
      persistent = true
    } catch {
      persistent = false
    }
  }
  function saveRun(interrupted) {
    if (!run) return
    if (running) accrue()
    running = false
    const entry = {
      ...run,
      interrupted,
      ended: Date.now(),
      pages: rows.map((row) => ({ ...row, ms: Math.round(row.ms) })),
    }
    if (persistent) history = readHistory()
    history = [entry, ...history.filter((item) => item.id !== entry.id)].slice(0, 20)
    writeHistory()
    run = null
    position = -1
  }
  function accrue() {
    const now = performance.now()
    if (running) rows[position].ms += now - stamp
    stamp = now
  }
  function enter() {
    if (!running || position === page()) return
    accrue()
    position = page()
    rows[position].visits++
    tick()
  }
  function start() {
    rows = template.map((row) => ({ ...row, visits: 0, ms: 0 }))
    const started = Date.now()
    run = { id: started + '-' + Math.random().toString(36).slice(2), started, target }
    position = page()
    rows[position].visits++
    running = true
    stamp = performance.now()
    tick()
  }
  function toggle() {
    if (!run) return start()
    if (running) {
      accrue()
      running = false
    } else {
      running = true
      stamp = performance.now()
      enter()
    }
    tick()
  }
  function finish() {
    if (!run) return
    saveRun(false)
    tick()
    showHistory()
  }
  let liveElapsed = 0,
    override = null,
    livePage = -1,
    pageStarted = 0,
    lastMode
  // A revised deadline only changes the pacing advice, never the recorded target.
  function pace(current, main, actual) {
    if (lastMode !== run) {
      lastMode = run
      override = null
      livePage = -1
    }
    if (livePage !== current) {
      livePage = current
      pageStarted = liveElapsed
    }
    if (!get('pace')) return
    const elapsed = run ? main : liveElapsed
    const left = (override ?? target) - elapsed
    const message = get('paceHint'),
      skip = get('skipOptional')
    skip.hidden = true
    if (current >= mainCount) {
      message.textContent = t('Appendix · Q&A', '附录 · 答疑')
      return
    }
    const planned = template[current].planned
    const rest = Math.max(0, planned - (run ? actual : liveElapsed - pageStarted))
    const later = template.slice(current + 1, mainCount).reduce((sum, r) => sum + r.planned, 0)
    const gap = rest + later - left
    const options = []
    let saved = 0
    for (let i = current; i < mainCount - 1 && saved < gap; i++) {
      if (!config.optional?.[i]) continue
      const amount = i === current ? rest : template[i].planned
      if (amount < 1000) continue
      saved += amount
      options.push(template[i].n + ' ' + template[i].title)
    }
    const ahead = gap >= 1000
    message.textContent =
      (ahead ? t('Cut ', '需缩短 ') + clock(gap) : t('On pace', '进度正常')) +
      (options.length ? t(' · Optional ', ' · 可略过 ') + options.join('、') + ' (' + clock(saved) + ')' : '')
    message.classList.toggle('slow', ahead)
    // Jump only across an uninterrupted block of optional pages, on explicit click.
    let next = current + (config.optional?.[current] ? 0 : 1)
    const first = next
    while (next < mainCount - 1 && config.optional?.[next]) next++
    if (ahead && next > first) {
      skip.hidden = false
      skip.textContent = t('Go to ', '跳至 ') + template[next].n + ' →'
      skip.onclick = () => Reveal.slide(next, 0, -1)
    }
  }
  function tick(live) {
    if (Number.isFinite(live)) {
      if (live < liveElapsed) {
        override = null
        pageStarted = 0
      }
      liveElapsed = live
    }
    if (!doc || doc.defaultView?.closed) return
    const current = page()
    const active = !!run
    get('reset').hidden = active
    get('practice').textContent = running
      ? t('Pause', '暂停')
      : active
        ? t('Resume', '继续')
        : t('Rehearse', '开始排练')
    get('finish').hidden = !active
    get('past').hidden = active
    get('past').textContent = t('History', '排练记录') + ' · ' + history.length
    get('past').disabled = !history.length
    get('meter').classList.toggle('paused', active && !running)
    get('rec').textContent = running
      ? t('Recording', '排练中')
      : active
        ? t('Paused', '已暂停')
        : t('Presenting', '放映中')
    const bonus = running ? performance.now() - stamp : 0
    let main = 0,
      extra = 0
    if (active)
      for (const [i, row] of rows.entries()) {
        const elapsed = row.ms + (i === position ? bonus : 0)
        if (row.appendix) extra += elapsed
        else main += elapsed
      }
    const actual = active ? rows[current].ms + (current === position ? bonus : 0) : 0
    pace(current, main, actual)
    const planned = template[current].planned
    const spent = active ? main : liveElapsed
    const used = active ? actual : Math.max(0, liveElapsed - pageStarted)
    const deadline = override ?? target
    get('pageElapsed').textContent = clock(used) + (planned ? ' / ' + clock(planned) : '')
    get('pageElapsed').classList.toggle('late', !!planned && used > planned)
    get('overall').previousElementSibling.textContent = active
      ? t('Main / target', '正文 / 目标')
      : t('Live / target', '放映 / 目标')
    get('overall').textContent = clock(spent) + (target ? ' / ' + clock(target) : '')
    get('remaining').textContent = !target
      ? t('Open timing', '自由计时')
      : (override !== null ? t('New ', '调整后 ') : '') +
        (spent > deadline
          ? t('Over ', '超时 ') + clock(spent - deadline)
          : t('Left ', '剩余 ') + clock(Math.ceil((deadline - spent) / 1000) * 1000))
    get('remaining').classList.toggle('late', !!target && spent > deadline)
    get('extra').textContent = active ? clock(extra) : '—'
    get('track').hidden = !target
    get('progress').style.width = (target ? Math.min(100, (100 * spent) / Math.max(1, deadline)) : 0) + '%'
    get('progress').classList.toggle('late', spent > deadline)
  }
  function totals(entry) {
    const main = entry.pages.filter((r) => !r.appendix)
    const extra = entry.pages.filter((r) => r.appendix)
    return {
      main,
      extra: total(extra, 'ms'),
      elapsed: total(main, 'ms'),
      visited: main.filter((r) => r.visits).length,
    }
  }
  function chaptersOf(pages) {
    const groups = new Map()
    for (const row of pages) {
      const name = (row.appendix ? 'A' : 'M') + row.chapter
      if (!groups.has(name))
        groups.set(name, {
          title: row.chapter,
          n: row.appendix ? 'A' : '',
          planned: 0,
          ms: 0,
          visits: 0,
          appendix: row.appendix,
        })
      const group = groups.get(name)
      for (const key of ['planned', 'ms', 'visits']) group[key] += row[key]
    }
    return [...groups.values()]
  }
  function label(entry) {
    const date = new Date(entry.started)
    const { main, visited, elapsed } = totals(entry)
    const when =
      date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
      ' ' +
      date.toTimeString().slice(0, 8)
    return (
      when +
      '　' +
      clock(elapsed) +
      '　' +
      visited +
      '/' +
      main.length +
      (entry.interrupted ? t(' · interrupted', ' · 中断') : '')
    )
  }
  function compareRuns() {
    const peak = Math.max(1, ...history.map((entry) => Math.max(entry.target, totals(entry).elapsed)))
    get('breakdown').innerHTML = history
      .map((entry, i) => {
        const { main, extra, elapsed, visited } = totals(entry)
        const complete = !entry.interrupted && visited === main.length
        const late = entry.target && elapsed >= entry.target + 1000
        const time = label(entry).split('　')[0]
        const status = entry.interrupted
          ? t('Interrupted', '中断')
          : !complete
            ? t('Partial', '部分')
            : t('Complete', '完整')
        return (
          '<tr class="' +
          (late ? 'over' : !complete ? 'missed' : '') +
          '"><td>' +
          pad(history.length - i) +
          '</td><td>' +
          '<button data-attempt="' +
          i +
          '">' +
          escape(time) +
          ' · ' +
          status +
          ' ↗</button>' +
          '<div class="scale"><i style="width:' +
          (100 * elapsed) / peak +
          '%"></i>' +
          (entry.target ? '<b style="left:' + (100 * entry.target) / peak + '%"></b>' : '') +
          '</div></td><td>' +
          visited +
          '/' +
          main.length +
          '</td><td>' +
          clock(elapsed) +
          '</td><td>' +
          (entry.target ? signed(elapsed - entry.target) : '—') +
          '</td><td>' +
          clock(extra) +
          '</td></tr>'
        )
      })
      .join('')
  }
  function renderReport() {
    const entry = history[selected]
    const { main, visited, elapsed, extra } = totals(entry)
    const previous = history
      .slice(selected + 1)
      .find(
        (e) =>
          !e.interrupted &&
          signature(e.pages) === signature(entry.pages) &&
          totals(e).visited === main.length,
      )
    const diff =
      previous && visited === main.length && !entry.interrupted ? elapsed - totals(previous).elapsed : null
    const change =
      diff === null ? '' : t('Against previous complete run ', '比上次同稿完整排练 ') + signed(diff)
    const comparable = signature(entry.pages) === activeSignature
    const items = section === 'pages' ? entry.pages : chaptersOf(entry.pages)
    const peak = Math.max(1, ...items.map((r) => Math.max(r.ms, r.planned)))
    const worst = main
      .filter((r) => r.visits && r.planned && r.ms >= r.planned + 1000)
      .sort((a, b) => b.ms - b.planned - (a.ms - a.planned))[0]
    const missed = main.filter((row) => !row.visits).map((row) => row.n)
    get('summary').innerHTML = [
      [t('Main', '正文用时'), clock(elapsed), change],
      [
        t('Target', '目标时长'),
        entry.target ? clock(entry.target) : '—',
        entry.target ? t('Difference ', '差额 ') + signed(elapsed - entry.target) : '',
      ],
      [
        t('Covered', '正文覆盖'),
        visited + ' / ' + main.length,
        missed.length ? t('Skipped ', '未讲 ') + missed.join('、') : t('All visited', '全部已讲'),
      ],
      [t('Appendix', '附录用时'), clock(extra), t('Outside target', '单独计时')],
    ]
      .map(
        ([name, value, detail]) =>
          '<div><span>' + name + '</span><b>' + value + '</b><small>' + escape(detail) + '</small></div>',
      )
      .join('')
    get('advice').textContent = worst
      ? t('Largest overrun · ', '超时最多 · ') +
        worst.n +
        '　' +
        worst.title +
        '　' +
        signed(worst.ms - worst.planned)
      : missed.length
        ? t('Partial run. Unvisited slides are marked in the table.', '本次为部分排练，未讲页已在表中标明。')
        : main.some((row) => row.planned)
          ? t('No page overran by a full second.', '各页均未超时一整秒。')
          : t('No target set. Times show actual delivery.', '本稿未设时长目标，表中显示实际用时。')
    get('byPage').setAttribute('aria-pressed', String(section === 'pages'))
    get('byChapter').setAttribute('aria-pressed', String(section === 'chapters'))
    get('byRun').setAttribute('aria-pressed', String(section === 'runs'))
    get('retention').textContent =
      (persistent
        ? t('Last 20 runs in this browser. ', '本浏览器保留最近 20 次。')
        : t('Storage unavailable. Export before closing. ', '本地存储不可用，请关闭前导出。')) +
      (section === 'runs'
        ? t('Select a run to see its pages.', '点击时间查看该次明细。导出和删除操作仅影响上方选中的记录。')
        : comparable
          ? t('Select a slide name to rehearse from it.', '点击页名可从该页重练。')
          : t('The deck has changed. Retry disabled.', '稿件已变化，已停用按页重练。'))
    const headings =
      section === 'runs'
        ? [
            t('Run', '排练时间'),
            t('Covered', '覆盖'),
            t('Main', '正文'),
            t('Delta', '差额'),
            t('Appendix', '附录'),
          ]
        : [
            t('Title', '标题'),
            t('Planned', '计划'),
            t('Actual', '实际'),
            t('Delta', '差额'),
            t('Visits', '进入次数'),
          ]
    get('columns').innerHTML = ['#', ...headings].map((s) => '<th>' + s + '</th>').join('')
    if (section === 'runs') return compareRuns()
    get('breakdown').innerHTML = items
      .map((r, i) => {
        const late = r.planned && r.ms >= r.planned + 1000
        const title = escape(r.title)
        const retry = section === 'pages' && comparable
        const name = retry
          ? '<button data-retry="' +
            i +
            '" title="' +
            t('Rehearse from here', '从这里开始排练') +
            '">' +
            title +
            ' ↗</button>'
          : title
        return (
          '<tr class="' +
          (late ? 'over' : !r.visits ? 'missed' : '') +
          '"><td>' +
          escape(r.n) +
          '</td><td>' +
          name +
          '<div class="scale"><i style="width:' +
          (100 * r.ms) / peak +
          '%"></i>' +
          (r.planned ? '<b style="left:' + (100 * r.planned) / peak + '%"></b>' : '') +
          '</div></td><td>' +
          (r.planned ? clock(r.planned) : '—') +
          '</td><td>' +
          (r.visits ? clock(r.ms) : t('Skipped', '未讲')) +
          '</td><td>' +
          (r.visits && r.planned ? signed(r.ms - r.planned) : '—') +
          '</td><td>' +
          Number(r.visits) +
          '</td></tr>'
        )
      })
      .join('')
  }
  function showHistory() {
    if (!history.length || run) return
    section = 'pages'
    selected = 0
    const picker = get('runs')
    picker.replaceChildren()
    for (const entry of history) {
      const option = doc.createElement('option')
      option.textContent = label(entry)
      picker.append(option)
    }
    renderReport()
    if (!get('report').open) get('report').showModal()
  }
  function csv() {
    const entry = history[selected]
    // Prefix formula-looking cells to keep imported titles literal in spreadsheets.
    const quote = (value) =>
      '"' +
      String(value)
        .replace(/^(\s*[=+\-@])/, "'$1")
        .replaceAll('"', '""') +
      '"'
    const lines = [
      [
        'started',
        'target_s',
        'page',
        'id',
        'title',
        'chapter',
        'appendix',
        'plan_s',
        'actual_s',
        'delta_s',
        'visits',
        'interrupted',
      ],
    ]
    for (const row of entry.pages)
      lines.push([
        new Date(entry.started).toISOString(),
        entry.target / 1000 || '',
        row.n,
        row.id,
        row.title,
        row.chapter,
        row.appendix,
        row.planned / 1000 || '',
        row.ms / 1000,
        row.planned && row.visits ? (row.ms - row.planned) / 1000 : '',
        row.visits,
        entry.interrupted,
      ])
    const text = lines
      .map((row) => row.map((value) => (typeof value === 'number' ? value : quote(value))).join(','))
      .join('\r\n')
    const a = doc.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }))
    a.download = slug + '-rehearsal-' + entry.started + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  function command(stop) {
    if (!doc || get('report').open) return
    if (stop) finish()
    else toggle()
  }
  function attach(document) {
    doc = document
    liveElapsed = 0
    livePage = -1
    if (!run) override = null
    doc
      .querySelector('.top strong')
      .insertAdjacentHTML(
        'afterend',
        '<button id="practice" title="R"></button><button id="finish" title="Shift + R">' +
          t('Finish', '结束并统计') +
          '</button><button id="past"></button>',
      )
    doc
      .querySelector('.top')
      .insertAdjacentHTML(
        'afterend',
        '<section id="meter"><div><span id="rec"></span><b id="remaining"></b></div><div><span>' +
          t('Main / target', '正文 / 目标') +
          '</span><b id="overall"></b></div><div><span>' +
          t('Page / plan', '当前页 / 计划') +
          '</span><b id="pageElapsed"></b></div><div><span>' +
          t('Appendix', '附录') +
          '</span><b id="extra"></b></div><div id="track"><i id="progress"></i></div></section>',
      )
    if (target) {
      get('meter').insertAdjacentHTML(
        'afterend',
        '<div id="pace"><span id="paceHint"></span><button id="skipOptional" hidden></button><button id="adjustTime">' +
          t('Set time left', '调整剩余时间') +
          '</button></div>',
      )
      get('adjustTime').onclick = () => {
        const value = doc.defaultView.prompt(
          t('Time left in minutes or mm:ss. Blank resets.', '还剩几分钟？可输入 2 或 2:30，留空恢复原计划。'),
        )
        if (value === null) return
        if (!value.trim()) override = null
        else {
          const match = /^(\d{1,4})(?::([0-5]\d))?$/.exec(value.trim())
          if (!match) return doc.defaultView.alert(t('Use mm:ss', '请使用 分:秒'))
          const now = performance.now()
          override =
            (run
              ? rows.filter((r) => !r.appendix).reduce((sum, r) => sum + r.ms, 0) +
                (running && position < mainCount ? now - stamp : 0)
              : liveElapsed) +
            (Number(match[1]) * 60 + Number(match[2] || 0)) * 1000
        }
        tick()
      }
    }
    doc.body.insertAdjacentHTML(
      'beforeend',
      '<dialog id="report" aria-labelledby="report-title"><header><h2 id="report-title">' +
        t('Rehearsal report', '排练统计') +
        '</h2><select id="runs" aria-label="' +
        t('History', '排练历史') +
        '"></select><button id="closeReport" aria-label="' +
        t('Close', '关闭') +
        '">×</button></header>' +
        '<div id="summary"></div><p id="advice"></p><div class="switch"><button id="byPage">' +
        t('Slides', '按页') +
        '</button><button id="byChapter">' +
        t('Chapters', '按章节') +
        '</button><button id="byRun">' +
        t('Compare', '历次对比') +
        '</button><button id="download">' +
        t('Export CSV', '导出 CSV') +
        '</button><button id="deleteRun">' +
        t('Delete', '删除本次') +
        '</button></div>' +
        '<div class="scroll"><table><thead><tr id="columns"></tr></thead><tbody id="breakdown"></tbody></table></div><footer id="retention"></footer></dialog>',
    )
    get('practice').onclick = toggle
    get('finish').onclick = finish
    get('past').onclick = showHistory
    get('closeReport').onclick = () => get('report').close()
    get('runs').onchange = (e) => {
      selected = e.target.selectedIndex
      renderReport()
    }
    get('byPage').onclick = () => {
      section = 'pages'
      renderReport()
    }
    get('byChapter').onclick = () => {
      section = 'chapters'
      renderReport()
    }
    get('byRun').onclick = () => {
      section = 'runs'
      renderReport()
    }
    get('download').onclick = csv
    get('deleteRun').onclick = () => {
      if (!doc.defaultView.confirm(t('Delete this rehearsal?', '删除本次排练记录？'))) return
      const id = history[selected].id
      if (persistent) history = readHistory()
      history = history.filter((row) => row.id !== id)
      writeHistory()
      tick()
      if (history.length) showHistory()
      else get('report').close()
    }
    get('breakdown').onclick = (e) => {
      const attempt = e.target.closest('[data-attempt]')
      if (attempt) {
        selected = Number(attempt.dataset.attempt)
        get('runs').selectedIndex = selected
        section = 'pages'
        renderReport()
        return
      }
      const button = e.target.closest('[data-retry]')
      if (!button) return
      get('report').close()
      Reveal.slide(Number(button.dataset.retry), 0, -1)
      start()
    }
    doc.defaultView.addEventListener('pagehide', () => {
      if (doc !== document) return
      doc = null
      if (running) toggle()
    })
    tick()
  }
  window.addEventListener('pagehide', () => saveRun(true))
  return { attach, tick, command, enter, alternate: config.alternates?.[0], planner: config.planner }
}
