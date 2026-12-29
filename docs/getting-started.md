# 从零制作第一份学术报告

[项目首页](../README.md) · [获取完整包](https://github.com/WenhowYu/Academic-Slides-Template-html/releases/latest) · [图文微调](editing.md) · [放映与排练](rehearsal.md)

这份教程用一组模拟训练曲线练习。你会先在浏览器里改几个字、挪一张图，再用一份短稿生成两种语言、两种时长的报告，最后导出给听众的 HTML 和 PDF。正式写作时，从原始模板再复制一份干净的报告。

## 选择下载方式

| 目的 | 下载或打开什么 | 需要安装什么 |
| --- | --- | --- |
| 看交互效果 | 从发布页下载 `features.html`，保存到电脑后用浏览器打开 | 现代桌面浏览器 |
| 浏览整套模板 | 下载 `Research-Slides-Template-v5.3.zip`，解压，进入 `research-slides` | 看成品只需浏览器 |
| 自己制作报告 | 使用上面的完整包，或按下文克隆源码 | Node.js 22.12+，检查和 PDF 导出还需要桌面版 Chrome |
| 把教程给同事 | 直接转发 `guide.html`，完整包内也有 `使用教程.html` | 浏览器。正文和截图可离线阅读，外部链接需联网 |

### 先逛一遍

完整包里的 `dist/` 可以离线打开。若从 Git 克隆或下载 GitHub 自动生成的源码包，请在项目根目录先运行 `npm ci`，再运行 `npm run build`。编辑时也可以在终端打印的本地网址后加相应文件名，例如 `/layouts.html`。

| 打开文件 | 试一试 |
| --- | --- |
| `dist/index.html` | 看默认报告。用方向键翻页，按 `?` 看快捷键 |
| `dist/versions.html` | 对照不同语言和时长包含的页，点标题跳到对应页 |
| `dist/layouts.html` | 找到需要的版式，复制片段到自己的稿件 |
| `dist/features.html` | 第 3 页点流程图，第 4 页点图例，第 9 页看文献表 |
| `dist/icons.html` | 搜索 `microscope`，复制图标写法 |
| `dist/lab.html` | 第 2 页旋转三维模型，第 3 页逐步讲解公式 |
| `dist/media.html` / `dist/lab-media.html` | 对照自己的素材清单与进阶示例的素材清单 |
| `dist/quality.html` | 运行 `npm run check` 后查看逐页检查结果 |

## 安装环境

1. 安装 [Node.js](https://nodejs.org/) 22.12 或更新版，安装后重新打开终端。npm 随 Node.js 一起安装。安装 [Chrome](https://www.google.com/chrome/) 以便做浏览器检查和 PDF 导出。
2. 在 macOS 打开「终端」，输入 `cd ` 后把解压的文件夹拖进窗口，按回车。Windows 可在资源管理器打开解压目录，在地址栏输入 `powershell` 并回车。Linux 可在文件夹内打开终端。
3. 检查版本和当前目录。应能看到 Node.js 与 npm 版本，文件列表里应有 `slides.md`、`package.json` 和 `scripts/`。

```sh
node -v
npm -v
ls
```

已经解压完整包的读者可直接进入下一步。如果习惯用 Git，在放置项目的父目录执行以下命令获取源码。

```sh
git clone https://github.com/WenhowYu/Academic-Slides-Template-html.git
cd Academic-Slides-Template-html
```

## 创建练习副本

在模板根目录执行下面四行。`copy` 可以在模板尚未安装依赖时运行。新目录必须在模板之外且尚不存在。

```sh
npm run copy -- ../try-format --example
cd ../try-format
npm ci
npm run edit
```

`--example` 会放入两张示意图和练习稿。首次运行 `npm ci` 需要联网。等到终端出现「图文微调」，打开它后面的网址，通常为 `http://127.0.0.1:4173/edit`。macOS 会尝试自动打开。端口已占用时看终端显示的实际端口。

请让这个终端继续运行。每次保存都会刷新放映预览。已经在运行 `npm run dev` 时，从放映页按 `M` 就可以编辑当前页。结束工作时，先保存，再回终端按 `Ctrl+C` 停止服务。

## 在浏览器里改字和调图

1. 左侧选择第一页，顶部选择中文、10 分钟版。点「模型对比」改成「误差对比」。
2. 在标题中拖选「第 30 轮」，确认工具栏显示选中字数。点一个新颜色，再按 **B**、*I* 或 <u>U</u> 切换对应样式。选中文字时字号作用于选区，只有插入光标时字号作用于整段。
3. 点右侧曲线图，将缩放改成 90%，再用方向键微调位置。可以直接拖图，也可拉四角等比缩放。
4. 点顶部的修改计数查看差异。按 `⌘S` 或 `Ctrl+S`，点击「放映」核对结果。再打开练习目录的 `slides.md`，能看到改过的文字和自动写入的 `@format`。
5. 切换到 5 分钟版，确认同一页的修改也生效。切到英文，看看独立的语言样式。给某个版本单独安排一页时用 `@only`。

![曲线图被选中后出现四角控制点和顶部的位置、缩放设置](examples/image-edit.png)

局部文字格式只作用于所选内容。含公式、代码、引用和自动生成图表的部分请在源稿里改。保存前自动备份将要改动的文件。完整操作见[图文微调手册](editing.md)。

## 用一份短稿生成四个版本

练习稿已包含 `assets/curve.svg` 和示例文献。请保留需要的练习成果，再把下面整段内容替换到 **练习副本** 的 `slides.md`，以 UTF-8 保存。不要复制最外层代码围栏。若想保留刚才的成果，可以先用 `--example` 再建一个练习目录。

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

在放映页按 `V` 打开时长对照页。中英文各有 5 分钟和 10 分钟版。短版有 2 页正文，长版有 3 页正文，两者各有 1 页参考文献附录。数字和引文均为演示内容，正式报告请替换。若编辑器仍显示旧稿，先保存需要保留的内容，再刷新编辑页。

### 读懂这份稿件

- 最上方一对 `---` 包围整份报告的设置。`file` 决定导出名前缀，`theme` 决定主题，`defaultDuration` 应当出现在 `durations` 中。
- 之后每个独占一行的 `---` 开始下一页。单页的 `@` 指令放在 `# 标题` 之前。`@id` 在同一版内唯一。`@chapter` 划分章节，`@layout` 选择版式。
- `+++` 将示例的方法页分成左右两栏。`>>>` 到下一页之前是讲稿。`@appendix` 开始附录，之后的页也计入附录。
- `[[中文 || English]]` 提供两种表达。`@min 10` 将方法页留给 10 分钟及更长的版本。`@time 0:20` 给封面分配 20 秒，`@weight 2` 让结果页在分配剩余时间时获得两倍权重。
- `[@curve]` 使用配套示例文献。`@layout references` 按出现顺序生成文献表。正式使用时将 YAML 中的 `bibliography` 改为 `references.bib`，在根目录的该文件中放入真实条目，并换成对应的引用键。

## 正式制作自己的报告

先在运行预览的终端按 `Ctrl+C`。回到最初解压或克隆的**模板根目录**，把 `my-talk` 换成新的报告名，执行以下命令。

```sh
npm run copy -- ../my-talk
cd ../my-talk
npm ci
npm run dev
```

`copy` 会复制当前目录的源稿、素材、样式、文档和工具。它会跳过 Git 历史、依赖、生成目录和编辑备份。在已有报告中运行会带上那份报告的内容。每次从干净模板开始即可避免混入旧稿。

### 先确定标题、语言、时长

编辑 `slides.md` 开头的 YAML。先改 `title`、`subtitle`、`author`、`affiliation`、`date`，需要英文时同时更新 `translations.en`。`file` 建议写成简短英文名，例如 `seminar`，不要带扩展名。将 `theme` 设为 `paper` 或 `cobalt` 即可切换整份报告的样式。

只做一份中文 10 分钟报告时，修改原有三项设置，保留其他行。逐页检查 `@min` 和 `@only` 过滤后是否仍有足够的时间、有效的章节和跳转目标。想让所有页都出现时，移除各页的时长过滤指令。

```yaml
languages: [zh-CN]
durations: [10]
defaultDuration: 10
```

### 再组织页面与素材

- **新增或重排**　在 `slides.md` 用 `---` 分页，连同 `@id`、`@format` 和讲稿一起移动。按 `L` 查看版式，复制后按实际需要更换标题和路径。长稿可以把一组页面放在 `sections/method.md`，在主稿中用独立的一页写 `@include sections/method.md`。
- **图与视频**　把图片放到 `assets/`，例如 `assets/result.png`，在页首用 `@image assets/result.png`，或在正文用 `![实验结果](assets/result.png)`。从章节文件引用时同样从项目根目录写起。视频请配一张静态封面，便于导出 PDF。多图、视频、演示和 CSS 调整见[排版手册](authoring.md)。
- **公式和数据**　行内公式用 `$E=mc^2$`。需要逐步推导时用 `derive`。在 `media.yml` 统一登记图表，用 `@asset` 引用。涉及 SVG 热区、CSV 曲线、表格、图标和文献时可复制[组件手册](features.md)的示例。三维、交叉引用与双语见[进阶手册](advanced.md)。
- **演讲者备注**　每页最后用独占一行的 `>>>` 开始。按 `S` 打开演讲者窗口。将讲稿窗口留在自己的屏幕，投影或会议共享只选放映窗口。

### 排练一遍

按 `V` 选时长，`R` 开始排练，再按可暂停和继续。`Shift+R` 结束并查看逐页偏差，点击超时的页名重练。附录单独计时。每个报告和版本在当前浏览器保留最近 20 次记录，重要记录请导出 CSV。按 `Q` 搜索答疑页，按 `U` 返回之前的讲解位置。详细操作见[排练统计](rehearsal.md)。

## 导出和分享

保存源稿后，在相应报告根目录执行下面的命令。如果预览终端还在工作，可先按 `Ctrl+C`，或在同一目录打开第二个终端。

```sh
npm run release
```

它会在本机依次运行 `check`、`share` 和 `pdf`。遇到错误会停止，修复后请重新执行。这个命令不会向 GitHub 上传文件。只要单文件 HTML 时可用 `npm run share`。只生成放映目录时用 `npm run build`。

| 要交付的内容 | 练习稿中的文件 | 默认模板中的文件 |
| --- | --- | --- |
| 自己放映，保留讲稿、排练和所有版本 | 完整 `dist/`，从 `index.html` 启动 | 同左 |
| 默认时长中文交互报告 | `exports/curve.html` | `exports/talk.html` |
| 默认时长中文静态 PDF | `exports/curve.pdf` | `exports/talk.pdf` |
| 中文 5 分钟版 | `exports/curve-5min.html` | `exports/talk-5min.html` |
| 英文 10 分钟版 | `exports/curve-en-10min.pdf` | `exports/talk-en-10min.pdf` |

导出前缀取决于 `file`。每个语言和时长组合都生成对应的 HTML 和 PDF。默认语言的默认时长另有一份不带时长的同内容副本。改稿后要重新导出，改名或删除版本后，旧文件可能仍留在 `exports/`。

### 发送之前逐项确认

- 在 `dist/quality.html` 检查标题溢出、缺图、字号和链接。修复后重新生成，在目标电脑上断网试放一次，并检查 PDF 的图、公式和分页。
- 分享给听众时，选定具体的 HTML 或 PDF。交互 HTML 移除了讲稿，PDF 不显示讲稿。视频在 PDF 里只显示封面，交互组件呈现静态状态。
- 附录也会导出。整页暂不公开时可标记 `@draft`，同步修复指向它的链接。HTML 可能内嵌真实数据、图像和模型。检查图源、坐标、论文链接和可识别信息。
- `slides.md`、`sections/`、`.slide-history/`、`dist/` 与质量报告可能含有未公开内容。分享自己做的报告时，避免把整个工作目录发出去。要分享这套通用模板，直接转发[项目首页](https://github.com/WenhowYu/Academic-Slides-Template-html)即可。
- 想放到个人网站时，可以把已核对的单文件 HTML 单独放进空目录，改名为 `index.html` 后交给静态站点托管。确认网站允许执行页面内的脚本，并用新浏览器窗口检查一次。线上静态页面没有写回源稿的编辑功能。

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 找不到 `npm` 或 Node.js 版本过低 | 安装 Node.js 22.12+，重开终端，再检查 `node -v` 和 `npm -v` |
| Windows 提示 `npm.ps1` 不允许运行 | 在 PowerShell 将命令中的 `npm` 换成 `npm.cmd`，例如 `npm.cmd ci`。也可使用命令提示符 |
| macOS 无法双击 `.command` | 在报告根目录打开终端，运行 `npm ci` 和 `npm run edit` |
| 找不到 `package.json` 或无法复制 | 确认已解压并进入含 `slides.md` 的那一层。`copy` 的目标不能已存在，也不能位于模板内部 |
| 没有 `dist/` 或依赖缺失 | 在当前副本运行 `npm ci`，成功后运行 `npm run build`。直接下载完整包也可离线观看 |
| 没有「编辑」按钮或按 `M` 无反应 | 用 `npm run edit` 启动，打开终端里实际的 `/edit` 网址。直接双击 HTML 只能放映 |
| 预览没变或打开了另一份报告 | 核对终端里的目录和端口。关闭不用的服务，解决终端提示的报错后刷新。外部已改稿时，先用「复制修改」保留未保存内容 |
| 图片或引用报错 | 核对 `assets/` 相对路径、大小写、扩展名及文献键。显式设置 `bibliography` 时，确保列表包含所需文献库 |
| `S`、`R` 没打开窗口 | 在本地放映页允许弹窗。用原浏览器和同一地址访问原排练记录 |
| 编辑后想恢复 | 先保留当前文件。从 `.slide-history/` 中找到对应时间的备份，将涉及的源文件按原路径放回。详细步骤见[图文微调](editing.md) |
| 检查、PDF 或界面测试找不到 Chrome | 安装桌面版 Chrome，或在当前终端将 `CHROME_PATH` 设为已有浏览器可执行文件的完整路径 |
| 想更新已有报告 | 从新版模板运行 `npm run upgrade -- ../my-talk` 预览变更，先读[升级与回退](advanced.md#升级以前的报告)再应用 |

### 指定浏览器路径

仅在 Chrome 无法被自动定位时使用。下面的路径是示例，请替换成实际安装位置。设置只影响当前终端及其启动的命令。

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
