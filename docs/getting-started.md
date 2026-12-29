# 从零制作第一份学术报告

[返回项目首页](../README.md) · [获取完整包](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/latest) · [图文微调手册](editing.md) · [多时长与排练](rehearsal.md)

这篇教程带你用 10 分钟完整走一遍 Research Slides 的核心工作流：先从一份自带模拟训练曲线的练习稿入手，在浏览器里体验直接改字、局部改色和拖动调图；接着用同一份短稿同步生成「中英文 × 5 / 10 分钟」四个版本；最后完成排练、质量检查并导出可离线分享的 HTML 与 PDF。

> **小提示**：练习时请放心折腾练习副本；正式写自己的报告时，再从干净的原始模板复制一份新目录即可。

---

## 一、按需选择下载方式

| 你现在的目标 | 应该拿哪个文件 | 环境要求 |
| --- | --- | --- |
| 只想点开看看交互效果 | 从发布页下载 `features.html`，双击用浏览器打开 | 任意现代桌面浏览器 |
| 离线逛遍 30 种版式与示例 | 下载完整包 `Research-Slides-Template-v5.3.zip` 并**先解压** | 浏览成品只需浏览器 |
| 动手写一份自己的报告 | 使用解压后的完整包，或通过 Git 克隆源码 | Node.js 22.12+；检查与 PDF 导出需桌面版 Chrome |
| 把中文教程发给组内同事 | 转发发布页的 `guide.html`（完整包内自带 `使用教程.html`） | 浏览器即可离线阅读全文与截图 |

### 先逛一逛现成演示

下载完整包解压后，进入 `research-slides/dist/` 即可直接离线浏览（如果你是通过 Git 克隆或下载 GitHub 自动生成的源码包，先按下一节装好依赖，再运行 `npm run build` 就会生成 `dist/`）：

| 打开这个文件 | 推荐试一试 |
| --- | --- |
| `dist/layouts.html` | **强烈推荐先看**：实时切换 8 套学术主题，按场景筛选并预览 30 种版式 |
| `dist/features.html` | 第 3 页点流程图逐步高亮放大，第 4 页点图例开关曲线，按 `T` 换主题、`P` 开激光笔、`D` 圈画 |
| `dist/lab.html` | 第 2 页拖动旋转三维模型与仿真轨迹，第 3 页按方向键看公式分步推导 |
| `dist/index.html` | 查看干净的默认报告模板，按 `?` 浏览全部快捷键 |
| `dist/versions.html` | 直观对比中英文及 5 / 10 / 20 分钟版的页面增减与时间预算 |
| `dist/icons.html` | 搜索 `microscope` 或 `显微镜`，一键复制科研图标写法 |
| `dist/media.html` / `dist/lab-media.html` | 对比空白素材清单与完整论文素材清单的管理视图 |
| `dist/quality.html` | 运行 `npm run check` 后查看逐页质量体检报告 |

---

## 二、准备本地环境

1. 安装 [Node.js](https://nodejs.org/) **22.12 或更新版本**（npm 会一并装好），安装完成后**重新打开终端**；同时安装桌面版 [Chrome](https://www.google.com/chrome/) 以支持自动检查与 PDF 导出。
2. 进入模板目录：
   - **macOS**：打开「终端」，输入 `cd `（注意末尾有个空格），把解压后的 `research-slides` 文件夹拖进窗口并回车。
   - **Windows**：在资源管理器打开解压目录，点击顶部地址栏输入 `powershell` 后回车。
   - **Linux**：在文件夹内右键打开终端。
3. 运行以下三条命令确认版本与目录位置（应能看到 `slides.md`、`package.json` 和 `scripts/`）：

```sh
node -v
npm -v
ls
```

如果你习惯用 Git 管理模板，在希望存放项目的父目录执行：

```sh
git clone https://github.com/WenhowYu/Academic-Slides-Template-html.git
cd Academic-Slides-Template-html
```

---

## 三、创建一份练习副本

Research Slides 的核心原则是**「一份报告一个独立目录」**。在模板根目录执行下面四行命令，创建一个带模拟图表与练习稿的实验副本（`copy` 命令本身不依赖 `node_modules`，目标目录需位于模板目录之外且尚未存在）：

```sh
npm run copy -- ../try-format --example
cd ../try-format
npm ci
npm run edit
```

- `--example` 会把两张模拟曲线图和一份 3 页练习稿放进 `../try-format`，不会改动原始模板。
- 首次运行 `npm ci` 需要联网安装依赖；随后终端会打印出「图文微调」地址（默认 `http://127.0.0.1:4173/edit`，若端口占用会自动顺延）。macOS 会尝试自动打开浏览器。
- 工作期间请保持这个终端窗口运行：每次保存都会自动热刷新预览。如果原本是通过 `npm run dev` 启动的放映预览，在幻灯片页面直接按 `M` 也能无缝跳进当前页的编辑界面。工作结束时先保存，再回到终端按 `Ctrl+C` 停止服务。

---

## 四、在浏览器里像 Keynote 一样改字和调图

打开编辑页面后，跟着做这 5 步，感受所见即所得的微调体验：

1. **改字**：左侧选中第 1 页，顶部确认当前是「中文 · 10 分钟」。直接单击画布中的「模型对比」，改成「误差对比」。
2. **局部重点强调**：在主标题里用鼠标拖选「第 30 轮」，顶部工具栏会显示已选字数。点一个醒目的颜色，再按 **B**、*I* 或 <u>U</u> 切换粗斜体与下划线。此时调整字号只作用于这几个字；如果取消选区只留插入光标，字号则作用于整段文字。
3. **拖动与缩放图片**：单击右侧曲线图，四周会出现四个控制点。你可以直接拖动移位、拉动四角等比缩放，也可以在顶栏将缩放改为 `90%`，并用键盘方向键做 `1 px` 精细对齐（按住 `Shift` 每次移动 `10 px`）。
4. **查看差异并保存**：点顶部修改计数预览变动，确认无误后按 `⌘ S` 或 `Ctrl S` 保存，再点「放映」核对实际呈现效果。此时打开 `../try-format/slides.md`，你会看到改动后的文字和编辑器自动维护的一行 `@format`。
5. **体验多版本联动**：在顶栏切到「5 分钟版」，刚才的文字与图片微调已经自动同步；再切到「英文版」，你会发现英文排版互不干扰，可以独立调字号与位置。

![选中曲线图后出现四角缩放控制点，顶栏可精确输入偏移坐标与缩放比例](examples/image-edit.png)

> **边界提示**：画布编辑专注于文字润色、局部强调和图片微调；涉及数学公式、代码块、文献引用、自动生成图表或增删页面时，请直接编辑源稿。每次保存前系统都会自动备份受影响的文件。更多细节见[图文微调手册](editing.md)。

---

## 五、用一份短稿同时生成四个版本

现在来体验 Research Slides 最省心的能力——**单源多版**。练习副本里已经准备好了 `assets/curve.svg` 和示例文献库，直接用下面这段完整内容替换 `../try-format/slides.md` 并以 UTF-8 保存（不要复制最外层的 ` ```markdown ` 围栏；如果想保留刚才的练习成果，可以先用 `--example` 另建一个副本）：

```markdown
---
title: 何时停止训练？
languages: [zh-CN, en]
translations:
  en:
    title: When should training stop?
durations: [5, 10]
defaultDuration: 10
theme: light
file: curve
bibliography: docs/examples/library.bib
---
@id start
@layout cover
@time 0:20

# {{title}}

[[从一条学习曲线读出变化 || Reading a learning curve]]

[[模拟实验 · 组会练习 || Simulated data · Lab meeting]]

>>>
[[先请听众猜一猜曲线会在哪里变平。 || Ask the audience where the curve flattens.]]

---
@id setup
@min 10
@chapter [[方法 || Method]]

# [[怎样比较两组误差？ || How do we compare the two groups?]]

## [[保持一致 || Keep fixed]]

[[两组都训练 50 轮。 || Train both groups for 50 epochs.]]

+++

## [[观察变化 || Measure]]

[[每隔 5 轮记录一次误差。 || Record error every five epochs.]]

---
@id evidence
@chapter [[结果 || Results]]
@layout split
@image assets/curve.svg
@alt [[两组训练误差随轮次下降 || Training error falls in both groups]]
@caption [[图 1　模拟训练曲线 || Figure 1. Simulated training curves]]
@weight 2

# [[第 30 轮后误差下降变慢 || Error falls more slowly after epoch 30]]

[[绿色曲线后段趋于平缓。 || The green curve starts to flatten.]]

[[还需检查验证集误差。 || Check validation error as well.]] [@curve]

>>>
[[指向绿色曲线，解释为何还需要验证集。 || Point to the green curve and explain the need for validation.]]

---
@id refs
@appendix
@layout references

# [[参考文献 || References]]
```

保存后回到放映页面，按 `V` 打开时长对照页，你会看到这份不到 70 行的短稿已经自动生成了 **中文 5 分钟、中文 10 分钟、英文 5 分钟、英文 10 分钟** 四个版本——其中 5 分钟版精简为 2 页正文，10 分钟版包含完整 3 页正文，且都附带自动排版的参考文献附录。（如果编辑器标签页仍显示旧内容，刷新页面即可同步。）

### 一分钟读懂稿件语法

- **全局配置**：最顶部一对 `---` 包裹 YAML 头部，控制标题、语言、时长列表、主题（`theme`）以及导出文件名前缀（`file`）。
- **分页与指令**：此后每个独占一行的 `---` 开启新的一页；`@` 指令放在 `# 标题` 之前，用来指定唯一页名（`@id`）、章节（`@chapter`）、版式（`@layout`）与图片（`@image`）。
- **分栏、讲稿与附录**：独占一行的 `+++` 把正文分成左右两栏卡片；`>>>` 之后直到下一页之前均为演讲者私有讲稿；`@appendix` 标记附录起点，此后所有页面单独编号计时。
- **双语与时长筛选**：`[[中文 || English]]` 在同一位置维护双语表达；`@min 10` 表示仅在 10 分钟及以上版本出现；`@time 0:20` 锁定固定秒数，`@weight 2` 让结果页分得两倍弹性时间。
- **自动文献表**：正文里写 `[@curve]` 即可生成上标与页脚短引，`@layout references` 会自动按首次出现顺序汇总已引用文献。正式写稿时把 YAML 中的 `bibliography` 改为 `references.bib`，并在根目录填入真实 BibTeX 条目即可。

---

## 六、正式开始制作自己的报告

回到终端按 `Ctrl+C` 结束练习预览，切回最初的**干净模板根目录**，把 `my-talk` 换成你的报告目录名：

```sh
npm run copy -- ../my-talk
cd ../my-talk
npm ci
npm run dev
```

> **提示**：请始终从干净的原始模板执行 `npm run copy`，避免把前一场报告的内容和素材带进新项目。

### 1. 先定下基础配置

打开新目录里的 `slides.md`，修改顶部 YAML 中的 `title`、`subtitle`、`author`、`affiliation`、`date`（做双语时同步更新 `translations.en`），把 `file` 改成简短的英文导出名（如 `seminar`），再从 8 套主题中挑选一套最契合会场环境的 `theme`（例如 `light`、`cobalt`、`paper`、`slate`、`sage`、`oxford`、`dark` 或 `ocean`）。

如果本次只需要单一语言和单一时长（例如 10 分钟中文组会），精简这三项即可：

```yaml
languages: [zh-CN]
durations: [10]
defaultDuration: 10
```

> 若精简了时长档位，记得顺手检查或移除各页不再需要的 `@min` / `@only` 指令，确保每个章节和页面跳转链接都指向保留下来的页面。

### 2. 搭骨架、填内容与素材

- **挑版式**：在本地放映页按 `L` 打开「版式与主题库」，30 种版式支持按场景筛选和一键复制，直接粘进 `slides.md` 的两页之间，再替换文字与路径即可。长报告可把部分章节拆到 `sections/method.md`，在主稿中用独立一页写 `@include sections/method.md`。
- **放图表与视频**：把图片、视频或 CSV 放进 `assets/`，路径统一从项目根目录写起（如 `assets/result.png`）。使用视频时务必搭配 `@image` 作为静态封面，确保 PDF 导出画面清晰。更多版式技巧见[写作与排版手册](authoring.md)。
- **公式、数据与三维组件**：行内公式写 `$E=mc^2$`，逐步推导用 `derive` 代码块；需要自动编号与跨页交叉引用时，把素材登记进 `media.yml` 并用 `@asset` 调用。交互 SVG、误差棒曲线、消融表、科研图标和三维场景分别详见[科研组件与放映工具](features.md)与[进阶写作与放映](advanced.md)。
- **写演讲备注**：在页面末尾另起一行写 `>>>`，下方即是仅讲者可见的提示。双屏放映时按 `S` 弹出讲稿窗口留给自己，投影或会议软件只共享幻灯片主窗口。

### 3. 上台前排练一次

在放映页按 `V` 选择目标时长，按 `R` 开始计时（再次按 `R` 暂停/继续），讲完按 `Shift + R` 结束并查看逐页偏差报告。哪一页超时了，直接点击页名就能针对性重练。答疑时按 `Q` 快速检索备份页，按 `U` 一键回到提问前的页面和分步位置。详见[多时长与排练手册](rehearsal.md)。

---

## 导出和分享

定稿保存后，在当前报告副本的根目录执行（如预览服务仍在运行，可按 `Ctrl+C` 停止或新开一个终端窗口）：

```sh
npm run release
```

该命令会在**本机**依次运行质量检查（`check`）、单文件 HTML 打包（`share`）和高清 PDF 导出（`pdf`），全程不会上传任何内容到网络。若遇到缺图、断链或页面溢出，命令会中断并指出具体位置，修复后重新运行即可。只想要单文件 HTML 可单独运行 `npm run share`，只刷新放映目录可运行 `npm run build`。

| 你的交付场景 | 练习稿输出位置 | 默认模板输出位置 |
| --- | --- | --- |
| 自己带去会场放映（含讲稿、排练与全部版本） | 整个 `dist/` 目录（从 `index.html` 打开） | 同左 |
| 发给听众：默认中文交互报告 | `exports/curve.html` | `exports/talk.html` |
| 发给听众：默认中文静态 PDF | `exports/curve.pdf` | `exports/talk.pdf` |
| 发给听众：中文 5 分钟版 | `exports/curve-5min.html` | `exports/talk-5min.html` |
| 发给听众：英文 10 分钟版 PDF | `exports/curve-en-10min.pdf` | `exports/talk-en-10min.pdf` |

系统会为每组「语言 × 时长」分别输出 HTML 与 PDF，并为默认版本额外保存一份不带时长后缀的副本。注意：修改源稿或调整版本列表后，请重新运行 `npm run release`，旧的导出文件不会自动删除。

### 发送前的五项核对清单

1. **看体检报告**：打开 `dist/quality.html`，确认没有页面溢出、缺图、字号偏小或对比度告警；并在断网环境下试放一遍，翻看导出的 PDF 分页与公式是否完整。
2. **选对交付文件**：对外只发送 `exports/` 里选定的具体 HTML 或 PDF。交互 HTML 已在编译前移除讲稿，PDF 不显示讲稿；视频在 PDF 中呈现为封面图，交互图表保持默认状态。
3. **检查附录与未公开数据**：`@appendix` 后的附录默认一同导出。若有暂不公开的页面，加 `@draft` 将其排除（同步检查是否还有链接指向它）。单文件 HTML 会内嵌图片、CSV 数值与三维点云坐标，发出前请确认不包含敏感或未发表数据。
4. **勿打包整个工作目录**：`slides.md`、`sections/`、`.slide-history/`、`dist/` 与质量报告都可能包含私人讲稿或草稿。发报告只发 `exports/` 里的成品；要向同行推荐这套空模板，直接分享[项目首页](https://github.com/WenhowYu/Academic-Slides-Template-html)即可。
5. **挂到个人学术主页**：将核对好的单文件 HTML 放入一个独立空目录并重命名为 `index.html`，直接交给 GitHub Pages 等静态托管即可（静态网页仅用于在线放映，不含本地写回编辑能力）。

---

## 常见问题与排障

| 遇到的现象 | 解决办法 |
| --- | --- |
| 提示找不到 `npm` 或 Node.js 版本偏低 | 安装 Node.js 22.12+ 后**重新打开终端**，用 `node -v` 与 `npm -v` 核对版本 |
| Windows PowerShell 报错 `npm.ps1` 禁止运行 | 把命令里的 `npm` 换成 `npm.cmd`（如 `npm.cmd ci`），或改用命令提示符（CMD） |
| macOS 双击 `.command` 无法启动或被拦截 | 直接在终端进入报告副本目录，依次运行 `npm ci` 和 `npm run edit` |
| 找不到 `package.json` 或 `copy` 失败 | 确认已先解压并进入了含 `slides.md` 的这一层；`copy` 的目标路径必须尚不存在且位于模板目录之外 |
| 目录里没有 `dist/` 或报错缺依赖 | 在当前目录先跑一次 `npm ci`，再执行 `npm run build`（直接下载完整包则自带 `dist/`） |
| 页面里看不到「编辑」按钮或按 `M` 没反应 | 必须通过 `npm run edit` / `npm run dev` 启动本地服务访问 `/edit`；直接双击静态 HTML 只能放映 |
| 改完稿预览没变化，或打开了另一份报告 | 检查终端当前路径与监听端口，关掉多余的旧预览进程；若源稿被外部软件修改过，先点「复制修改」留底再刷新 |
| 图片找不到或文献引用报错 | 核对 `assets/` 相对路径、大小写与后缀名；若在 YAML 手动指定了 `bibliography`，确认目标 `.bib` 已列在其中 |
| 按 `S` 或 `R` 弹不出讲稿窗口 | 在浏览器地址栏允许当前本地页面的弹窗；排练记录绑定浏览器与访问地址，请在同一环境查看历史 |
| 改坏了想回退到保存前的版本 | 先保留当前文件，在 `.slide-history/` 中按时间戳找到对应备份，将 `slides.md` 或 `sections/...` 覆盖回原路径并刷新。详见[图文微调手册](editing.md) |
| 运行检查、PDF 导出或界面测试提示找不到 Chrome | 安装桌面版 Chrome，或在当前终端通过下方 `CHROME_PATH` 环境变量手动指定浏览器路径 |
| 旧版本报告想升级到最新引擎 | 从新版模板根目录运行 `npm run upgrade -- ../my-talk` 预览变更，阅读[升级以前的报告](advanced.md#升级以前的报告)后再应用 |

### 手动指定 Chrome 路径

仅当自动检测找不到本机 Chrome 时需要设置（请将下方路径替换为你电脑上的实际路径，设置仅对当前终端会话有效）：

**macOS**

```sh
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
npm run check
```

**Windows PowerShell**

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run check
```

**Linux**

```sh
export CHROME_PATH="/usr/bin/google-chrome"
npm run check
```
