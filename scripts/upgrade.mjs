// Run from a trusted, unpacked release, without installing any dependencies.
// Compare a previous release's hashes before touching an existing report.
import { createHash } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  realpathSync,
  lstatSync,
  copyFileSync,
  mkdirSync,
  rmSync,
  mkdtempSync,
  renameSync,
} from 'node:fs'
import { join, dirname, sep, basename } from 'node:path'

const [path, ...flags] = process.argv.slice(2)
const parse = (file) => JSON.parse(readFileSync(file, 'utf8'))
const digest = (file) =>
  existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : null
const fail = (message) => {
  throw Error(message)
}
if (
  !path ||
  !(
    flags.length === 0 ||
    (flags.length === 1 && flags[0] === '--apply') ||
    (flags.length === 2 && flags[0] === '--restore')
  )
)
  fail('用法 npm run upgrade -- ../报告目录 [--apply 或 --restore 备份目录]')
const src = realpathSync('.'),
  root = realpathSync(path)
if (src === root || root.startsWith(src + sep) || src.startsWith(root + sep))
  fail('请选择模板目录之外的独立副本')
const dest = (name) => join(root, name)
const pkg = parse(dest('package.json'))
if (pkg.name !== 'research-slides' || !existsSync(dest('slides.md'))) fail('目标不是 Research Slides 报告')
const release = parse('.engine.json')
const map = '.engine.json'
const names = [...Object.keys(release.files), map]
function guard(name) {
  if (
    !names.includes(name) ||
    !(
      /^(scripts|theme|tests|docs)\//.test(name) ||
      ['编辑文字.command', '启动预览.command', 'package.json', 'package-lock.json', map].includes(name)
    ) ||
    name.split('/').some((s) => s === '.' || s === '..' || !s)
  )
    fail('拒绝修改非模板文件 ' + name)
  let p = root
  for (const part of name.split('/')) {
    p = join(p, part)
    try {
      if (lstatSync(p).isSymbolicLink()) fail('目标路径包含符号链接 ' + p)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  }
  if (existsSync(p) && !lstatSync(p).isFile()) fail('目标路径不是文件 ' + p)
}
for (const name of names) guard(name)
function replace(source, target) {
  mkdirSync(dirname(target), { recursive: true })
  const tmp = mkdtempSync(join(dirname(target), '.update-'))
  try {
    copyFileSync(source, join(tmp, 'item'))
    renameSync(join(tmp, 'item'), target)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
function restore(dir, entries) {
  for (const { name, before } of entries) {
    if (before === null) rmSync(dest(name), { force: true })
    else replace(join(dir, 'files', name), dest(name))
  }
}
function rollback() {
  const dir = realpathSync(flags[1]),
    info = parse(join(dir, 'backup.json'))
  if (info.root !== root || !Array.isArray(info.changes)) fail('备份不属于目标目录')
  for (const item of info.changes) {
    guard(item.name)
    if (digest(dest(item.name)) !== item.after) fail('升级后文件已被编辑，暂不覆盖 ' + item.name)
    if (digest(join(dir, 'files', item.name)) !== item.before) fail('备份不完整 ' + item.name)
  }
  restore(dir, info.changes)
  console.log('已还原 ' + info.changes.length + ' 个文件。进入报告目录运行 npm ci 和 npm run build。')
}
function upgrade() {
  const previous = existsSync(dest(map)) ? parse(dest(map)) : parse('scripts/legacy.json')[pkg.version]
  if (!previous?.files || previous.version !== pkg.version)
    fail('无法核对旧版本。支持原版 v3、v4 和包含 .engine.json 的后续版本。')
  const parts = (v) => v.split('.').map(Number)
  const a = parts(pkg.version),
    b = parts(release.version)
  const different = a.findIndex((v, i) => v !== b[i])
  if (different >= 0 && a[different] > b[different]) fail('此工具不执行降级，请使用升级时创建的备份')
  const changes = [],
    conflicts = []
  for (const name of names) {
    const before = digest(dest(name)),
      after = digest(name)
    if (name !== map && (!after || after !== release.files[name]))
      fail('源模板文件已更改，请使用原始发行包 ' + name)
    if (before === after) continue
    if (name !== map && before !== null && previous.files[name] !== before) conflicts.push(name)
    else changes.push({ name, before, after })
  }
  console.log(
    pkg.version +
      ' → ' +
      release.version +
      ' · ' +
      changes.length +
      ' 项更新 · ' +
      conflicts.length +
      ' 项冲突',
  )
  for (const row of changes) console.log((row.before ? '更新 ' : '新增 ') + row.name)
  if (conflicts.length)
    fail(
      '以下模板文件已在报告中单独修改，未写入任何文件。请先手动合并或移出这些文件\n' + conflicts.join('\n'),
    )
  if (!changes.length) return
  if (!flags.length) return console.log('以上为预览，尚未写入。加 --apply 执行并备份。')
  const dir = mkdtempSync(join(dirname(root), '.' + basename(root) + '-backup-'))
  for (const { name, before } of changes) {
    if (!before) continue
    const file = join(dir, 'files', name)
    mkdirSync(dirname(file), { recursive: true })
    copyFileSync(dest(name), file)
    if (digest(file) !== before) fail('备份校验失败 ' + name)
  }
  writeFileSync(join(dir, 'backup.json'), JSON.stringify({ root, changes }, null, 2))
  console.log('备份目录 ' + dir)
  const done = []
  try {
    for (const entry of changes) {
      if (digest(dest(entry.name)) !== entry.before) fail('检测到并发编辑 ' + entry.name)
      replace(entry.name, dest(entry.name))
      done.push(entry)
    }
  } catch (e) {
    restore(dir, done.reverse())
    throw e
  }
  console.log('已更新模板。进入报告目录运行 npm ci 和 npm run build。')
}
if (flags[0] === '--restore') rollback()
else upgrade()
