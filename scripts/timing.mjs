// Durations in the front matter are minutes. All per-page budgets are integral seconds.
export function durations(meta) {
  const list = meta.durations
  if (list === undefined && meta.defaultDuration === undefined) return [null]
  if (
    !Array.isArray(list) ||
    !list.length ||
    !list.every((n) => Number.isSafeInteger(n) && n > 0 && n <= 1440) ||
    new Set(list).size !== list.length
  )
    throw Error('durations 应是互不重复的分钟数列表（1–1440），例如 [5, 10, 20]')
  if (meta.defaultDuration !== undefined && !list.includes(meta.defaultDuration))
    throw Error('defaultDuration 必须在 durations 中')
  return [...list].sort((a, b) => a - b)
}

export function includesPage(page, minutes, choices) {
  if (page.min && page.only) throw Error('@min 和 @only 不能同时使用')
  if ((page.min || page.only) && minutes === null) throw Error('使用 @min 或 @only 前请先设置 durations')
  if (page.min) {
    if (!/^\d+$/.test(page.min) || !(Number(page.min) > 0) || Number(page.min) > choices.at(-1))
      throw Error('@min 需要不超过最长版本的正整数分钟数')
    return minutes >= Number(page.min)
  }
  if (page.only) {
    const values = page.only
      .split(/[,，\s]+/)
      .filter(Boolean)
      .map(Number)
    if (!values.length || !values.every((v) => choices.includes(v)))
      throw Error('@only 只能使用 durations 中的分钟数')
    return values.includes(minutes)
  }
  return true
}

function fixed(page) {
  if (page.time === undefined) return null
  const m = /^(?:(\d+):([0-5]\d)|(\d+))$/.exec(page.time)
  const seconds = m && (m[3] ? Number(m[3]) : Number(m[1]) * 60 + Number(m[2]))
  if (!Number.isSafeInteger(seconds) || seconds < 1)
    throw Error(page.where + ' · @time 请使用正整数秒或 分:秒，如 1:30')
  return seconds
}

export function budget(slides, minutes) {
  const plan = slides.map(() => 0),
    flex = []
  let remaining = (minutes || 0) * 60
  for (const [i, p] of slides.entries()) {
    if (p.appendix) continue
    if (p.weight && p.time) throw Error(p.where + ' · @time 与 @weight 只能指定一个')
    const seconds = fixed(p)
    if (seconds !== null) {
      plan[i] = seconds
      remaining -= seconds
    } else {
      const weight = Number(p.weight ?? { cover: 0.35, closing: 0.35, chapter: 0.25 }[p.layout] ?? 1)
      if (!Number.isFinite(weight) || weight <= 0 || weight > 10000)
        throw Error(p.where + ' · @weight 需要正数（不超过 10000）')
      flex.push({ i, weight })
    }
  }
  if (minutes === null) return plan
  if (remaining < flex.length)
    throw Error('固定页时长过长，无法为每个正文页至少留出 1 秒。请调整 @time 或 durations')
  if (!flex.length) return plan // A deliberately unallocated buffer is valid.
  const sum = flex.reduce((a, b) => a + b.weight, 0)
  // Largest remainders keep the published budgets consistent with the total.
  for (const row of flex) {
    const share = ((remaining - flex.length) * row.weight) / sum
    row.fraction = share - Math.floor(share)
    plan[row.i] = 1 + Math.floor(share)
  }
  let spare = minutes * 60 - plan.reduce((a, b) => a + b, 0)
  for (const row of flex.sort((a, b) => b.fraction - a.fraction)) {
    if (spare-- <= 0) break
    plan[row.i]++
  }
  return plan
}
