// Offsets use DOM Range's UTF-16 units. Runs are sorted, disjoint intervals;
// unformatted text is implicit. Browser and static renderer use the same CSS.
const properties = ['color', 'size', 'bold', 'italic', 'underline']
export function sameRuns(a = [], b = []) {
  return (
    a.length === b.length &&
    a.every(
      (r, i) => r.start === b[i].start && r.end === b[i].end && properties.every((k) => r[k] === b[i][k]),
    )
  )
}
export function runCSS({ color, size, bold, italic, underline }) {
  return (
    (color ? 'color:' + color + ';' : '') +
    (size ? 'font-size:' + size + 'px;' : '') +
    (bold ? 'font-weight:850;' : '') +
    (italic ? 'font-style:italic;font-synthesis:weight style;' : '') +
    (underline ? 'text-decoration:underline;text-underline-offset:0.12em;' : '')
  )
}
function append(out, start, end, values) {
  if (start >= end || !properties.some((k) => values[k])) return
  const previous = out.at(-1)
  if (previous?.end === start && properties.every((k) => previous[k] === (values[k] || undefined))) {
    previous.end = end
    return
  }
  const run = { start, end }
  for (const k of properties) if (values[k]) run[k] = values[k]
  out.push(run)
}
export function portions(runs = [], start, end) {
  const parts = []
  let cursor = start
  for (const r of runs) {
    if (r.end <= start) continue
    if (r.start >= end) break
    if (cursor < r.start) parts.push({ start: cursor, end: r.start })
    cursor = Math.min(end, r.end)
    parts.push({ ...r, start: Math.max(start, r.start), end: cursor })
  }
  if (cursor < end) parts.push({ start: cursor, end })
  return parts
}
export function mark(runs = [], start, end, patch) {
  const out = []
  for (const r of runs) if (r.start < start) append(out, r.start, Math.min(start, r.end), r)
  if (patch)
    for (const part of portions(runs, start, end)) append(out, part.start, part.end, { ...part, ...patch })
  for (const r of runs) if (r.end > end) append(out, Math.max(r.start, end), r.end, r)
  return out
}
// Replacing text inside a styled phrase carries the phrase's formatting.
// Inserting immediately outside it does not extend it to adjacent words.
export function spliceRuns(runs = [], from, to, length) {
  const out = [],
    delta = length - (to - from)
  for (const r of runs) {
    if (r.end <= from) append(out, r.start, r.end, r)
    else if (r.start >= to) append(out, r.start + delta, r.end + delta, r)
    else if (r.start <= from && to <= r.end) append(out, r.start, r.end + delta, r)
    else {
      append(out, r.start, from, r)
      append(out, from + length, r.end + delta, r)
    }
  }
  return out
}
export function difference(before, after, region) {
  if (region) {
    const { start, end } = region,
      length = after.length - before.length + end - start
    if (
      length >= 0 &&
      before.slice(0, start) === after.slice(0, start) &&
      before.slice(end) === after.slice(start + length)
    )
      return { start, end, length }
  }
  let start = 0,
    last = before.length,
    tail = after.length
  while (start < last && start < tail && before[start] === after[start]) start++
  if (start > 0 && /[\ud800-\udbff]/.test(before[start - 1])) start--
  while (last > start && tail > start && before[last - 1] === after[tail - 1]) {
    last--
    tail--
  }
  if (last < before.length && /[\udc00-\udfff]/.test(before[last])) {
    last++
    tail++
  }
  return { start, end: last, length: tail - start }
}
