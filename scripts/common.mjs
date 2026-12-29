import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { sep, extname } from 'node:path'

export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export function componentFile(path, ext) {
  if (typeof path !== 'string' || extname(path).toLowerCase() !== ext)
    throw Error('请指定本地 ' + ext + ' 文件')
  if (!existsSync(path)) throw Error('找不到文件 ' + path)
  const file = realpathSync(path)
  const roots = ext === '.bib' ? ['.'] : ['assets', 'docs/examples']
  if (!roots.some((dir) => existsSync(dir) && file.startsWith(realpathSync(dir) + sep)))
    throw Error('文件不在允许的目录中 ' + path)
  return readFileSync(file, 'utf8')
}
