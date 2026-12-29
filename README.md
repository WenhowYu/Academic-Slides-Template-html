# Research Slides · 学术报告 HTML 模板

**用 Markdown 写一份稿件，在浏览器里所见即所得地微调、排练与放映。**  
面向组会、学术会议与答辩场景：一套源稿即可同步生成 **中英文 × 5 / 10 / 20 分钟** 多个版本，内置 **8 套学术主题与 30 种版式**，支持 BibTeX 引用、交互图表、公式推导与三维轨迹演示，最终一键导出可离线打开的单文件 HTML 和高清 PDF。

**[下载完整包 v5.3.0](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/Research-Slides-Template-v5.3.zip)**　·　[从零制作第一份报告](docs/getting-started.md)　·　[下载离线教程](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/guide.html)　·　[交互演示 HTML](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/features.html)　·　[示例 PDF](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/features.pdf)

---

## 为什么做这套模板？

学术报告常常面临两难：用 PowerPoint / Keynote 调整视觉很顺手，却难以管理多语言、多时长版本，也塞不进交互图表与 BibTeX；用 Beamer 便于版本控制和排公式，调整图片位置、局部改色和视觉美感却又十分费力。

Research Slides 尝试兼顾两边：

- **写稿靠 Markdown，微调像 Keynote**：内容结构、公式与文献用纯文本维护；字号、局部加粗改色、图片位置与缩放可以直接在浏览器画布上拖动完成，并安全写回源稿。
- **开箱即用的学术审美**：内置 **8 套精选学术主题**（松绿雅白、瑞士钴蓝、典雅书卷、极简瑞士、莫兰迪青、学院藏青、曜石暖铜、深海极光）与 **30 个版式片段**（KPI 指标卡、贡献卡片、四象限矩阵、时间轴、定理框、多图画廊、消融表等），复制即可使用。
- **科研表达原生组件**：直接接入 `references.bib`、离线 Lucide 科研图标、SVG 分步高亮与局部放大、CSV 误差棒图表、公式分步推导以及轻量三维模型/点云/轨迹演示。
- **一稿多版 + 科学排练**：同一份 `slides.md` 自动派生不同时长与中英文版本；内置排练计时、逐页偏差分析、现场临时缩时建议，以及按 `Q` 快速检索备份页、按 `U` 原位返回的答疑机制。
- **完全离线，讲稿隔离**：所有字体、图标和脚本均本地打包；导出的分享版单文件 HTML 会在生成前彻底剥离私人讲稿，PDF 同步输出。

![图文微调界面：在画布上选中标题里的「第 30 轮」，直接设置局部颜色与粗斜体样式](docs/examples/selection.png)

*上图数据为模拟演示；模板默认主稿保持干净，仅包含 6 页通用占位正文与 1 页附录。*

---

## 三分钟上手

### 方式一：先不装环境，直接体验效果

点击顶部 **[下载完整包 v5.3.0](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/Research-Slides-Template-v5.3.zip)**，**解压后**直接用浏览器双击以下文件（无需安装 Node.js）：

- `dist/layouts.html`：进入「版式与主题库」，实时切换 8 套主题并预览 30 种版式。
- `dist/features.html`：体验 9 页交互演示（第 3 页点 SVG 分步放大，第 4 页点图例切换曲线，按 `T` 换主题、`P` 开激光笔、`D` 画笔圈画、`Esc` 退出）。
- `dist/lab.html`：体验三维轨迹旋转播放、公式逐步推导与按 `Q` 答疑搜索。
- `dist/versions.html`：查看同一份稿件如何派生中英文和不同时长版本。

> **注意**：通过 GitHub 的 **Code → Download ZIP** 或 `git clone` 获取的是纯源码，不含 `dist/`。请按下方步骤安装依赖并运行 `npm run build` 即可生成。

### 方式二：动手制作你的第一份报告

本地编辑与导出需要 [Node.js](https://nodejs.org/)（22.12 或更新版）以及桌面版 Chrome（用于质量检查与 PDF 导出）。

**推荐工作习惯：保留一份干净的模板目录，每做一场新报告就复制出一个独立副本。**

如果使用 Git 克隆源码，先进入仓库根目录（下载完整包解压后直接进入 `research-slides` 目录）：

```sh
git clone https://github.com/WenhowYu/Academic-Slides-Template-html.git
cd Academic-Slides-Template-html
```

在确认当前目录包含 `package.json` 和 `slides.md` 后，执行以下四行命令新建并启动一份报告：

```sh
npm run copy -- ../my-talk
cd ../my-talk
npm ci
npm run edit
```

等待终端打印出「图文微调」的本机地址（默认 `http://127.0.0.1:4173/edit`），用浏览器打开即可开始编辑：

- **微调图文**：单击文字即可修改，拖选几个字即可改色或切换 **B** / *I* / <u>U</u>，拖动图片即可移位缩放；按 `⌘ S` 或 `Ctrl S` 写回源稿并实时刷新预览。
- **增删页面与公式**：用你喜欢的编辑器打开副本中的 [slides.md](slides.md)（按 `L` 可随时从版式库复制现成片段）。
- **macOS 快捷方式**：也可以直接在副本文件夹中双击 `编辑文字.command` 或 `启动预览.command`（首次运行需联网安装依赖）。
- **想体验带图的完整示例**：在模板根目录执行 `npm run copy -- ../try-format --example`，进入 `../try-format` 运行 `npm ci` 和 `npm run edit` 即可复现上方截图。
- **准备交付分享**：在报告副本内运行 `npm run release`，将生成的 `exports/talk.html` 或 `exports/talk.pdf` 发给听众；含讲稿的 `dist/` 留给自己现场放映。详见[导出和分享](docs/getting-started.md#导出和分享)。

工作期间请保持预览终端运行，结束后按 `Ctrl+C` 即可停止本地服务。

![版式与主题库：实时预览 8 套主题与 30 个精选版式片段](docs/examples/template-studio.png)

---

## 按场景查阅手册

| 你想完成什么 | 推荐阅读 |
| --- | --- |
| 零基础跑通全流程：环境安装、练习稿体验、正式开写与排障 | [从零制作第一份报告](docs/getting-started.md) |
| 在画布上改字、局部文字改色加粗、拖动缩放图片、恢复备份 | [图文微调手册](docs/editing.md) |
| 熟悉 30 种版式、双栏、公式、视频、讲稿与按章节拆文件 | [写作与排版手册](docs/authoring.md) · [版式源码](docs/layouts.md) |
| 使用 BibTeX 引文、科研图标、交互 SVG、CSV 图表、8 套主题与画笔 | [科研组件与放映工具](docs/features.md) · [演示源码](docs/examples/features.md) |
| 用一份稿件管理 5 / 10 / 20 分钟版本、计时排练与导出统计 | [多时长与排练手册](docs/rehearsal.md) |
| 维护中英双语主稿、论文素材编号与交叉引用、公式推导、三维场景 | [进阶写作与放映](docs/advanced.md) · [演示源码](docs/examples/lab.md) |
| 现场答疑搜页、主持人临时限时应对、质量检查与升级旧报告 | [现场控时与维护](docs/advanced.md) |

![排练统计面板：逐页对照计划与实际用时，快速定位超时页并支持单页重练](docs/examples/rehearsal-report.png)

---

## 常用命令速查

以下命令均在**当前报告副本根目录**下运行（`npm ci` 只需在首次创建副本或升级模板后执行一次）：

| 命令 | 作用说明 |
| --- | --- |
| `npm run dev` / `npm run edit` | 启动本机实时预览服务（分别打开放映视图或图文微调视图；放映中按 `M` 可直接切到编辑） |
| `npm run build` | 编译生成包含讲稿的离线放映目录 `dist/` |
| `npm run check` | 调用本机 Chrome 检查所有版本的溢出、缺图、对比度与估时，生成 `dist/quality.html` |
| `npm run share` / `npm run pdf` | 分别导出不含讲稿的单文件 HTML 或高清 PDF |
| `npm run release` | 依次执行检查、单文件 HTML 导出与 PDF 导出，成品统一输出到 `exports/` |
| `npm run manual` | 将全套中文教程与截图打包为可离线转发的单文件 `exports/guide.html` |
| `npm run upgrade -- ../my-talk` | 从新版模板安全预览旧报告的引擎升级差异（详见[升级以前的报告](docs/advanced.md#升级以前的报告)） |
| `npm test` / `npm run test:ui` | 运行单元测试与本机 Chrome 端到端交互回归测试 |

---

## 日常写稿只需关注这些文件

| 路径 | 用途 |
| --- | --- |
| [slides.md](slides.md) | 报告主稿：顶部 YAML 配置标题、署名、主题与时长，正文用 `---` 分页 |
| `assets/` | 存放自己的论文插图、演示视频、分组 SVG 与 CSV 数据（引用路径统一从根目录写起） |
| [media.yml](media.yml) | 可选：统一登记图片、视频与表格清单，启用自动编号与交叉引用 |
| `sections/` | 可选：长报告可按章节拆分文件，在主稿中用 `@include` 指定顺序 |
| [references.bib](references.bib) | 可选：存放 BibTeX 文献库，分库可放进 `refs/` |
| [references.yml](references.yml) | 可选：为常用图源或短引定义简写键 |
| [custom.css](custom.css) | 可选：仅针对当前报告的轻量样式覆盖 |

> `theme/`、`scripts/`、`tests/` 属于模板引擎，`dist/` 与 `exports/` 是自动生成目录，平时写稿无需手动改动。

---

## 放映快捷键与分享须知

| 快捷键 | 功能 |
| --- | --- |
| `←` / `→` / 空格 | 翻页或逐步展开要点 |
| `O` / `G` | 缩略图总览 / 按物理页码快速跳转 |
| `S` | 打开独立的演讲者窗口（含讲稿、计时器与下一页预览；双屏放映时仅共享主窗口） |
| `Q` / `U` | 答疑关键词搜索 / 一键返回提问前的页面与分步位置 |
| `R` / `Shift + R` | 开始、暂停或继续排练 / 结束排练并生成逐页统计 |
| `V` / `I` | 打开时长与逐页计划 / 另开同一时长的另一语言版本 |
| `M` / `L` | 从本机预览进入当前页图文微调 / 打开版式与主题库 |
| `T` | 临时切换 8 套放映主题（永久生效请改 `slides.md` 顶部的 `theme`） |
| `P` / `D` / `E` | 激光笔 / 自由画笔 / 橡皮擦（`Z` 撤销、`Y` 重做、`C` 清页、`Esc` 退出） |
| `F` / `B` / `?` | 全屏 / 暂时黑屏 / 快捷键帮助 |
| 单击正文图片 | 全屏放大查看，再次点击局部 2× 缩放，`Esc` 关闭 |

**分享前的两条安全底线**：
1. **分清 `dist/` 与 `exports/`**：自己带去会场放映用 `dist/`（含讲稿与排练工具）；发给听众或挂到主页用 `exports/` 中对应的单文件 HTML 或 PDF（讲稿已在构建前彻底移除）。
2. **留心未公开内容**：`@appendix` 后的附录默认随报告一起导出；暂不公开的页面请在页首加 `@draft`。改稿后旧的导出文件不会自动覆盖，发出去前记得重新跑一次 `npm run release`。

---

## 致谢与依赖说明

初始章节导航与媒体展示思路借鉴自 [Agentic Robotics](https://wangjingbo1219.github.io/agentic_robotics_lecture/#1)。核心渲染与科研组件基于 reveal.js、Marked、KaTeX、YAML、parse5、@retorquere/bibtex-parser、Lucide、csv-parse 与 d3-scale 构建；拉丁字体本地打包了 Manrope、IBM Plex Sans 与 IBM Plex Mono，中文字体调用操作系统默认黑体/宋体。全部运行时开源许可均随 `dist/lib/licenses/` 及单文件 HTML 一并附带。
