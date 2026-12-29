import { parse } from 'csv-parse/sync'
import { scaleLinear, scaleBand } from 'd3-scale'
import { escape as esc, componentFile } from './common.mjs'

function dataset({ csv, rows }) {
  if (Boolean(csv) === Boolean(rows)) throw Error('图表需选择 csv 文件或含表头的 rows')
  const table = csv
    ? parse(componentFile(csv, '.csv'), { bom: true, trim: true, skip_empty_lines: true })
    : rows
  if (!Array.isArray(table) || table.length < 2 || !Array.isArray(table[0]))
    throw Error('数据至少需要表头和一行记录')
  const headings = table[0].map((k) => String(k).trim())
  if (headings.some((k) => !k) || new Set(headings).size !== headings.length) throw Error('表头为空或重名')
  const body = table.slice(1)
  if (body.some((row) => !Array.isArray(row) || row.length !== headings.length)) throw Error('数据列数不一致')
  const col = (key) => {
    const i = headings.indexOf(key)
    if (i === -1) throw Error('找不到列 ' + key)
    return body.map((row) => row[i])
  }
  function numbers(key) {
    return col(key).map((v, i) => {
      if (!['string', 'number'].includes(typeof v) || !String(v).trim() || !Number.isFinite(Number(v)))
        throw Error(key + ' 第 ' + (i + 1) + ' 条数据必须是数值')
      return Number(v)
    })
  }
  return { headings, col, numbers }
}

export function ablation(opts) {
  const { headings, col, numbers } = dataset(opts)
  const keys = opts.columns ?? headings
  const best = opts.best ?? {}
  if (!Array.isArray(keys) || !keys.length || Object.keys(best).some((k) => !keys.includes(k)))
    throw Error('请核对消融表 columns 和 best 的列名')
  const columns = keys.map((key) => {
    const data = col(key)
    const dir = best[key]
    if (!dir) return { key, data }
    if (!['min', 'max'].includes(dir)) throw Error('best 只支持 min / max')
    const numeric = numbers(key)
    const optimum = numeric.reduce((a, b) => Math[dir](a, b))
    return { key, dir, data, numeric, optimum }
  })
  return `<table class="ablation"><thead><tr>${columns.map((c) => `<th>${esc(c.key)}${c.dir === 'min' ? ' ↓' : c.dir === 'max' ? ' ↑' : ''}</th>`).join('')}</tr></thead><tbody>${columns[0].data
    .map(
      (_, i) =>
        '<tr>' +
        columns
          .map((c) => {
            const winner = c.dir && c.numeric[i] === c.optimum
            return (
              '<td>' + (winner ? '<strong>' + esc(c.data[i]) + '</strong>' : esc(c.data[i] ?? '')) + '</td>'
            )
          })
          .join('') +
        '</tr>',
    )
    .join('')}</tbody></table>`
}

const f = (n) => Number(n.toPrecision(8))
const line = (x1, y1, x2, y2, cls = '') =>
  `<line class="${cls}" x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}"/>`
const label = (x, y, text, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(text)}</text>`

export function plot(options) {
  const { x, series, type = 'line', xlabel = x, ylabel = '', domain } = options
  if (!['line', 'scatter', 'bar'].includes(type)) throw Error('图表 type 可选 line、bar、scatter')
  if (!Array.isArray(series) || !series.length || series.length > 5) throw Error('请配置 1 至 5 个 series')
  const { col, numbers } = dataset(options)
  const bar = type === 'bar'
  const xs = bar ? col(x).map(String) : numbers(x)
  if (type !== 'scatter' && new Set(xs).size !== xs.length)
    throw Error('横轴有重复值，散点数据请使用 scatter')
  const sets = series.map((s, i) => {
    const { y, error, label } = typeof s === 'string' ? { y: s } : s
    const ys = numbers(y),
      errors = error ? numbers(error) : ys.map(() => 0)
    if (errors.some((n) => n < 0)) throw Error('误差必须非负')
    const points = ys.map((v, j) => ({ x: xs[j], y: v, e: errors[j] }))
    if (!bar) points.sort((a, b) => a.x - b.x)
    return { i, points, name: label || y }
  })
  const all = sets.flatMap((s) => s.points)
  let lo = bar ? 0 : Infinity,
    hi = bar ? 0 : -Infinity
  for (const p of all) {
    lo = Math.min(lo, p.y - p.e)
    hi = Math.max(hi, p.y + p.e)
  }
  if (
    domain &&
    (!Array.isArray(domain) ||
      domain.length !== 2 ||
      !domain.every(Number.isFinite) ||
      domain[0] >= domain[1] ||
      domain[0] > lo ||
      domain[1] < hi)
  )
    throw Error('domain 必须覆盖全部数值和误差，柱状图还需包含零')
  if (lo === hi) {
    lo -= 1
    hi += 1
  }
  const scaleY = scaleLinear()
    .range([378, 28])
    .domain(domain || [lo, hi])
  if (!domain) scaleY.nice(5)
  const yTicks = scaleY.ticks(5)
  const left = Math.max(102, Math.max(...yTicks.map((n) => String(f(n)).length)) * 15 + 60)
  const right = 1220
  const min = bar ? 0 : all.reduce((n, p) => Math.min(n, p.x), Infinity)
  const max = bar ? 0 : all.reduce((n, p) => Math.max(n, p.x), -Infinity)
  const scaleX = bar
    ? scaleBand().domain(xs).range([left, right]).padding(0.28)
    : scaleLinear()
        .domain(min === max ? [min - 1, max + 1] : [min, max])
        .range([left + 9, right - 9])
  const xTicks = bar
    ? xs
    : [...new Set(xs)].length <= 10
      ? [...new Set(xs)].sort((a, b) => a - b)
      : scaleX.ticks(7)
  const center = (v) => scaleX(v) + (bar ? scaleX.bandwidth() / 2 : 0)
  const axes =
    yTicks
      .map(
        (v) =>
          line(left, scaleY(v), right, scaleY(v), 'gridline') +
          `<text class="tick" x="${left - 18}" y="${scaleY(v) + 8}" text-anchor="end">${esc(f(v))}</text>`,
      )
      .join('') +
    xTicks.map((v) => `<text class="tick" x="${center(v)}" y="418" text-anchor="middle">${esc(bar ? v : f(v))}</text>`).join('') +
    line(left, 378, right, 378, 'axis') +
    `<text class="axis-label" x="${(left + right) / 2}" y="463" text-anchor="middle">${esc(xlabel)}</text>` +
    `<text class="axis-label" text-anchor="middle" transform="translate(24,203) rotate(-90)">${esc(ylabel)}</text>`
  const marks = sets
    .map(({ i, points, name }) => {
      const w = bar ? scaleX.bandwidth() / sets.length : 0
      const path =
        type === 'line'
          ? `<polyline points="${points.map((p) => center(p.x) + ',' + scaleY(p.y)).join(' ')}" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
          : ''
      return `<g class="series s${i}" data-series="${i}">${path}${points
        .map((p) => {
          const cx = center(p.x) + (bar ? w * (i - (sets.length - 1) / 2) : 0)
          const cy = scaleY(p.y),
            top = scaleY(p.y + p.e),
            bottom = scaleY(p.y - p.e)
          const note = esc(name + ' · ' + p.x + ' / ' + p.y + (p.e ? ' ± ' + p.e : ''))
          const barW = Math.max(8, w * 0.82)
          const marker = bar
            ? `<rect class="bar-rect" x="${cx - barW / 2}" width="${barW}" y="${Math.min(cy, scaleY(0))}" height="${Math.abs(cy - scaleY(0))}" rx="6" fill="currentColor" stroke="none"/>`
            : i % 2 === 0
              ? `<circle cx="${cx}" cy="${cy}" r="6.5"/>`
              : `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" rx="2.5"/>`
          const err = p.e
            ? '<g class="errors">' +
              line(cx, top, cx, bottom) +
              line(cx - 8, top, cx + 8, top) +
              line(cx - 8, bottom, cx + 8, bottom) +
              '</g>'
            : ''
          return `<g class="point"><title>${note}</title>${err}${marker}</g>`
        })
        .join('')}</g>`
    })
    .join('')
  return `<div class="plot ${type}" data-prevent-swipe>
 <div class="legend">${sets.map((s) => `<button class="s${s.i}" type="button" aria-pressed="true" data-toggle="${s.i}">${esc(s.name)}</button>`).join('')}</div>
 <svg viewBox="0 0 1280 478" role="img" aria-label="${esc(options.alt || [xlabel, ylabel, ...sets.map((s) => s.name)].join(' / '))}">${axes}${marks}</svg>
 </div>`
}
