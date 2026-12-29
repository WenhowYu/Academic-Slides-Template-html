import { parse } from 'csv-parse/sync'
import { componentFile, escape } from './common.mjs'

function coordinate(value, where) {
  if (value == null || String(value).trim() === '' || !Number.isFinite(Number(value)))
    throw Error(where + ' · 坐标需要有限数值')
  return Number(value)
}
function samples(file, trajectory) {
  if (!file) return []
  const data = parse(componentFile(file, '.csv'), {
    bom: true,
    columns: true,
    trim: true,
    skip_empty_lines: true,
  })
  if (!data.length) throw Error(file + ' 没有数据行')
  let last = -Infinity
  return data.map((r, i) => {
    const xyz = ['x', 'y', 'z'].map((k) => coordinate(r[k], file + ' 第 ' + (i + 2) + ' 行 ' + k))
    if (trajectory) {
      const time = coordinate(r.t ?? i, file + ' 时间列 t')
      if (time <= last) throw Error(file + ' · 时间列 t 需要严格递增')
      last = time
      xyz.push(time)
    }
    return xyz
  })
}
function mesh(file) {
  const vertices = [],
    triangles = []
  if (!file) return { vertices, triangles }
  for (const line of componentFile(file, '.obj').split(/\r?\n/)) {
    const [type, ...fields] = line.split('#')[0].trim().split(/\s+/)
    if (type === 'v') vertices.push([0, 1, 2].map((i) => coordinate(fields[i], file)))
    if (type !== 'f') continue
    const face = fields.map((token) => {
      const idx = Number(token.split('/')[0])
      const offset = idx > 0 ? idx - 1 : vertices.length + idx
      if (!Number.isInteger(idx) || !vertices[offset]) throw Error(file + ' · OBJ 面索引错误 ' + token)
      return offset
    })
    for (let i = 2; i < face.length; i++) triangles.push([face[0], face[i - 1], face[i]])
  }
  if (!triangles.length) throw Error(file + ' · 需要带顶点与面的 OBJ')
  return { vertices, triangles }
}
export function scene({
  src,
  cloud,
  trajectory,
  follow = false,
  seconds = 8,
  alt = '3D',
  scale = 1,
  angle = 30,
  elevation = 25,
}) {
  if (
    ![seconds, scale, angle, elevation].every(Number.isFinite) ||
    seconds <= 0 ||
    scale <= 0 ||
    typeof follow !== 'boolean'
  )
    throw Error('请检查 scene3d 的时长、角度与缩放')
  if (src?.endsWith('.csv')) {
    cloud = src
    src = null
  }
  const geometry = mesh(src)
  const points = samples(cloud, false),
    path = samples(trajectory, true)
  if (!points.length && !geometry.vertices.length && !path.length)
    throw Error('scene3d 需要 src、cloud 或 trajectory')
  if (path.length === 1 || (follow && !path.length)) throw Error('轨迹至少需要两个采样点')
  const payload = { ...geometry, points, path, follow, seconds, scale, angle, elevation }
  return `<div class="space3d" data-prevent-swipe><canvas width="1920" height="650" role="img" aria-label="${escape(alt)}" tabindex="0"></canvas>
 <div class="space-controls"><button type="button" data-home>↺</button><button type="button" data-minus>−</button><button type="button" data-plus>+</button>
 ${path.length ? '<button type="button" data-play>▶</button><input type="range" min="0" max="1000" value="0" step="1"><output></output>' : ''}
 <span></span></div><script type="application/json" class="geometry">${JSON.stringify(payload)}</script></div>`
}
