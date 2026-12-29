import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, cpSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
const source = `---
title: 报告题目 # keep
author: 'A. Li'
languages: [zh-CN, en]
translations:
  en:
    title: A title
durations: [5, 10]
---
@layout cover
@id cover
@outline

# {{title}}

**{{author}}**

>>>
[[仅讲者可见 || Notes only]]

---
@include sections/body.md
`
const section = `@chapter [[研究 || Study]]
@id data
@takeaway [[[返回 || Back]]](#cover)

# [[结果 || Results]]

| 项目 | 值 | 误差 |
| --- | --- | --- |
| 样本 | … | … |

>>>
请注意 $x^2$ 和 \`code\`。

---
@chapter [[研究 || Study]]
@id end
@min 10
@layout closing

# 结束

**{{author}}**

\`\`\`bars
unit: '%'
rows: [[Sample, 50]]
\`\`\`
`
export function fixture(server = false) {
  const dir = mkdtempSync(join(tmpdir(), 'rs-edit-'))
  const path = (f) => join(dir, f)
  const read = (file) => readFileSync(path(file), 'utf8')
  const write = (file, text) => writeFileSync(path(file), text)
  mkdirSync(path('sections'))
  write('slides.md', '\uFEFF' + source.replaceAll('\n', '\r\n'))
  write('sections/body.md', section)
  if (server) {
    for (const name of ['theme', 'scripts', 'docs']) cpSync(name, path(name), { recursive: true })
    symlinkSync(resolve('node_modules'), path('node_modules'), 'junction')
  }
  function pictures() {
    mkdirSync(path('assets'))
    write(
      'assets/sample.svg',
      '<svg width="400" height="240" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="240" fill="#147664"/></svg>',
    )
    write(
      'sections/body.md',
      read('sections/body.md') +
        `
---
@id split
@layout split
@image assets/sample.svg
@caption Caption

# Diagram

Text on the left.

---
@id pair
@layout compare

# Compare

![Same](assets/sample.svg)

+++

![Same](assets/sample.svg)
`,
    )
  }
  return { dir, path, read, write, pictures, cleanup: () => rmSync(dir, { recursive: true, force: true }) }
}
