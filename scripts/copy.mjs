// Work without installing dependencies in the template first.
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { resolve, relative, sep } from 'node:path'
const args = process.argv.slice(2)
const example = args.length === 2 && args[1] === '--example'
if (args.length !== 1 && !example) {
  console.error('请提供一个新目录，例如 npm run copy -- ../my-talk')
  process.exit(1)
}
const target = resolve(args[0])
if (existsSync(target) || !relative('.', target).startsWith('..' + sep)) {
  console.error('为保留现有文件，请选择模板目录之外、尚不存在的目标目录。')
  process.exit(1)
}
mkdirSync(target, { recursive: true })
for (const file of [
  'slides.md',
  'media.yml',
  '.engine.json',
  'assets',
  'sections',
  'custom.css',
  'references.yml',
  'references.bib',
  'refs',
  'package.json',
  'package-lock.json',
  '.gitignore',
  '.gitattributes',
  'README.md',
  'docs',
  'scripts',
  'tests',
  'theme',
  '启动预览.command',
  '编辑文字.command',
]) {
  if (
    example &&
    ['media.yml', 'references.yml', 'references.bib', 'custom.css', 'sections', 'refs'].includes(file)
  )
    continue
  const source = example && ['slides.md', 'assets'].includes(file) ? 'docs/examples/edit/' + file : file
  if (existsSync(source))
    cpSync(source, resolve(target, file), {
      recursive: true,
      errorOnExist: true,
      force: false,
      filter: (path) => !path.endsWith('.DS_Store'),
    })
}
console.log(
  (example ? '已创建独立的图文示例 ' : '已复制当前源稿与素材至 ') +
    target +
    '。在新目录双击“编辑文字.command”改字，或用“启动预览.command”放映。',
)
