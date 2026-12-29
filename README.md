# Research Slides · HTML 学术报告模板

用 Markdown 写一份学术报告，在浏览器里改字、调图、排练和放映。同一份稿件可以生成中英文、5 / 10 / 20 分钟版，最后导出可离线打开的单文件 HTML 和 PDF。

**[下载完整包 v5.3.0](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/Research-Slides-Template-v5.3.zip)**　·　[从零制作第一份报告](docs/getting-started.md)　·　[下载离线教程](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/guide.html)　·　[交互演示 HTML](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/features.html)　·　[示例 PDF](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/download/v5.3.0/features.pdf)

![图文微调界面。选中标题里的「第 30 轮」，单独设置文字颜色、加粗、斜体和下划线](docs/examples/selection.png)

*截图中的曲线为模拟数据。默认主稿只放通用占位文字，包含 6 页正文和 1 页附录。*

## 第一次使用

### 只想看效果

下载上方完整包，**先解压**，双击 `dist/features.html`。试试在第 3 页点击 SVG 模块、第 4 页切换曲线，再按 `T` 切换主题、`P` 打开激光笔、`D` 批注、`Esc` 退出。打开 `dist/versions.html` 可以选语言和时长，`dist/layouts.html` 可以浏览 30 种版式。只看演示无需安装 Node.js。

GitHub 的 **Code → Download ZIP** 和 Git 克隆提供源码。用这两种方式下载时，请先按下节安装依赖并运行 `npm run build` 生成 `dist/`。

### 想动手改一份

安装 [Node.js](https://nodejs.org/) 22.12 或更新版和桌面版 Chrome。保留一份干净的模板，**每份报告使用独立目录**。从完整包下载的用户直接在解压后的 `research-slides` 目录打开终端。使用 Git 的用户先执行下面两行。

```sh
git clone https://github.com/WenhowYu/Academic-Slides-Template-html.git
cd Academic-Slides-Template-html
```

接下来假定你在模板根目录，能看到 `package.json` 和 `slides.md`。执行下面四行即可新建自己的报告。

```sh
npm run copy -- ../my-talk
cd ../my-talk
npm ci
npm run edit
```

打开终端打印的「图文微调」地址，默认是 `http://127.0.0.1:4173/edit`。点标题改字，拖选几个字改颜色或点 **B**、*I*、<u>U</u>，按 `Ctrl+S` 或 `⌘S` 写回源稿。新增页面、替换图片路径和公式请编辑 [slides.md](slides.md)。保留预览终端，结束时按 `Ctrl+C`。

- **macOS** 也可以在副本里双击 `编辑文字.command` 或 `启动预览.command`。首次安装依赖需要联网。
- **想复现截图**，从模板根目录用 `npm run copy -- ../try-format --example` 创建独立示例，再到 `../try-format` 运行 `npm ci` 和 `npm run edit`。可拖动图片，用四角控制点等比缩放。
- **准备分享**，在报告副本内运行 `npm run release`。把 `exports/talk.html` 或 `exports/talk.pdf` 发给听众。`dist/` 含讲稿，留给自己放映。详见[导出与隐私检查](docs/getting-started.md#导出和分享)。

## 按任务查教程

| 我想做什么 | 从这里开始 |
| --- | --- |
| 安装、复制模板、写第一份报告、处理常见报错 | [完整入门教程](docs/getting-started.md) |
| 点击改字、只改选中文字、移动缩放图片、恢复备份 | [图文微调](docs/editing.md) |
| 写封面、分栏、图注、公式、视频、讲稿，按章节拆文件 | [写作与排版](docs/authoring.md) · [版式源码](docs/layouts.md) |
| 用 BibTeX、科研图标、交互 SVG、CSV 图表、现场批注与 8 套主题 | [科研组件与放映工具](docs/features.md) · [演示源码](docs/examples/features.md) |
| 按时长取舍页面、分配时间、复盘统计、导出 CSV | [多时长与排练](docs/rehearsal.md) |
| 做双语报告、管理论文素材、分步推导、演示三维模型和轨迹 | [进阶手册](docs/advanced.md) · [演示源码](docs/examples/lab.md) |
| 答疑搜索、临时缩时、排查溢出、升级旧报告 | [现场控时与维护](docs/advanced.md) |

![排练结束后可以按页比较计划和实际用时，检查超时及跳过的页面](docs/examples/rehearsal-report.png)

## 常用命令

在当前报告目录执行。`npm ci` 安装锁定的依赖，首次使用或升级依赖后运行一次。

| 命令 | 结果 |
| --- | --- |
| `npm run dev` / `npm run edit` | 启动同一个本机预览服务，选择放映或微调入口。已启动其中一个时，放映中按 `M` 即可进入编辑 |
| `npm run build` | 生成含讲稿的离线放映目录 `dist/` |
| `npm run check` | 用 Chrome 检查全部版本，生成 `dist/quality.html` 和 `exports/quality.json` |
| `npm run share` / `npm run pdf` | 分别生成单文件 HTML 或 PDF |
| `npm run release` | 依次检查、导出 HTML 和 PDF，输出留在本地 `exports/` |
| `npm run manual` | 将中文操作手册和截图打包成可独立阅读的 `exports/guide.html` |
| `npm run upgrade -- ../my-talk` | 从新版模板预览升级差异。[应用与回退说明](docs/advanced.md#升级以前的报告) |
| `npm test` / `npm run test:ui` | 运行单元测试或用本机 Chrome 做界面回归测试 |

## 项目结构

| 路径 | 用途 |
| --- | --- |
| [slides.md](slides.md) | 稿件入口。开头改标题、署名、日期、配色和导出文件名，正文用 `---` 分页 |
| [media.yml](media.yml) | 论文图表、视频、数据文件和来源的统一清单 |
| `assets/` | 放自己的图、视频、分组 SVG 和 CSV。素材路径从报告根目录写起 |
| `sections/` | 可选。长报告按章节拆分，在主稿中显式指定顺序 |
| [references.bib](references.bib) | 可选。存放 BibTeX 文献，分库放在 `refs/` |
| [references.yml](references.yml) | 可选。为反复引用的论文或图源定义短引 |
| [custom.css](custom.css) | 可选。给这一份报告微调样式 |

`theme/` 是默认样式和播放器，`scripts/` 是编译、检查和导出工具，`tests/` 是回归测试。一般写稿无需改动。`dist/` 与 `exports/` 是生成文件，不要直接编辑。

## 放映与分享

- **现场讲**　运行 `npm run build` 后用 Chrome 打开 `dist/index.html`。换电脑时带走整个 `dist/` 文件夹。它包含讲稿，适合自己放映。现场批注与临时主题在刷新页面后清空，不影响源稿和导出文件。
- **发给他人**　运行 `npm run release`，会检查并导出全部语言和时长，例如 `exports/talk-5min.html` 和 `exports/talk-5min.pdf`。默认版本另存为 `exports/talk.html` 和 `exports/talk.pdf`。HTML 保留交互并内嵌本地素材，PDF 用视频封面和滑块默认值。两者都不显示讲稿。单文件 HTML 在生成前移除讲稿。`talk` 可在主稿中改为其他文件名。
- **注意范围**　`@appendix` 后的附录会一起导出。用 `@draft` 标记整页可让该页退出预览和导出。发布前请检查对外版本的正文、附录、链接和图片，尤其是未公开的研究结果。旧导出文件不会随着改稿自动更新。

| 快捷键 | 功能 |
| --- | --- |
| `←` / `→` / 空格 | 翻页或逐条显示 |
| `O` / `G` | 缩略图总览 / 按整份报告的物理页码跳转 |
| `Q` / `U` | 答疑搜索 / 返回原来的页和步骤 |
| `M` | 从本机预览进入当前页的图文微调模式 |
| `I` | 另开同一时长的另一语言版（本地双语放映） |
| `V` | 本地演讲版的时长对照与逐页计划 |
| `R` / `Shift + R` | 本地开始、暂停、继续排练 / 结束并查看统计 |
| `S` | 独立的讲稿、计时器与下一页预览。允许弹窗，双屏时只共享放映窗口 |
| `P` / `D` / `E` | 激光笔 / 画笔 / 橡皮擦，`Esc` 退出 |
| `Z` / `Y` / `C` | 批注模式下撤销 / 重做 / 清空本页 |
| `T` | 临时切换主题，长期设置请修改 `slides.md` 顶部的 `theme` |
| `L` | 在本地演讲版中打开版式速查页 |
| `F` / `B` / `?` | 全屏 / 暂时黑屏 / 快捷键帮助 |
| 点击正文图片 | 放大查看，再点局部放大，按 `Esc` 返回 |

## 维护说明

默认版式借鉴了 [Agentic Robotics](https://wangjingbo1219.github.io/agentic_robotics_lecture/#1) 的章节导航与媒体展示方式。本项目使用 reveal.js、Marked、KaTeX、YAML 和 parse5。新增组件使用 @retorquere/bibtex-parser、Lucide、csv-parse 和 d3-scale。本地打包 Manrope、IBM Plex Sans 和 IBM Plex Mono。中文字体由操作系统提供。运行时许可文本在 `dist/lib/licenses/`，也随单文件 HTML 提供。`@` 指令是本项目的写作约定。
