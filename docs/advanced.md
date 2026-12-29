# 进阶写作与放映

[入门教程](getting-started.md) · [演示源码](examples/lab.md) · [演示素材清单](examples/materials.yml) · [质量检查](#演讲质量检查)

解压完整包或运行 `npm run build` 后，打开 `dist/lab.html` 试用交互演示，`dist/lab-media.html` 查看配套素材，`dist/versions.html` 选择主稿的语言和时长。

演示单独保存在 `docs/examples/`。第 2 页展示三维数据，第 3 页是公式推导，第 5 页有交叉引用。演示使用虚构文献和合成数据。自己的内容放在 `slides.md`、`sections/` 和 `assets/`，保留示例目录供版式库与演示构建使用。

## 答疑搜索与原位返回

- 按 `Q` 搜索。可查页名、标题、正文、图注、公式的 TeX 片段、文献键和已有的文献标题。关键词用空格隔开，同时匹配。标题、标签和备份页优先。
- 选择「备份页」「公式」「实验」「论文」筛选。按上下键和回车跳转，目标页会展开全部步骤。按 `U` 返回提问之前的页面和分步位置。连续查多页仍可一次回到原位。
- 在演讲者窗口按 `Q` 可以私下查找，确认跳转时才改变放映画面。在放映窗口按 `Q` 会直接展示搜索框。
- 在页首添加 `@tags ablation 消融 基线对照` 可以补充关键词。搜索不读取讲稿。标签、文献键和引用条目的标题属于公开内容。分享版也能搜索。

## 论文素材、编号与交叉引用

将文件放在 `assets/`，参考[示例清单](examples/materials.yml)编辑根目录 `media.yml`。以下名字和路径都可替换。图表键需以英文字母开头，后续可使用英文、数字、连字符和下划线。

```yaml
setup:
  type: image
  src: assets/setup.svg
  caption: 实验系统
  en: Experimental setup
  credit: 作者绘制
  creditEn: Original drawing
trial:
  type: video
  src: assets/trial.mp4
  poster: assets/poster.png
  caption: 实验视频
scores:
  type: table
  src: assets/scores.csv
  caption: 比较结果
  options:
    best: { Accuracy: max, Latency: min }
```

在一页的开头引用素材。正文内的 `[[ref:setup]]` 会变成带跳转链接的「图 1」，英文版自动使用「Fig. 1」。视频和表格各自单独编号。重复使用相同素材保留同一编号，回链指向第一次展示它的页面。

```markdown
---
@id setup-page
@layout wide
@asset setup

# 实验系统如何工作？

---
# 控制变量

根据 [[ref:setup]] 解释各模块的作用。
```

- 图片、视频适合 `wide` 或 `split`。表格、绘图、分组 SVG 和三维场景可直接用默认正文页。每页通过 `@asset` 载入一个登记项。仍可使用原有的 Markdown 图片和 `@image`。
- `type` 可选 `image`、`video`、`table`、`plot`、`vector`、`scene3d`。后四种的 `options` 对应[组件手册](features.md)或下文的参数，主文件统一填 `src`。可在清单中写 `cite: paperKey` 接入文献管理。`en` 和 `creditEn` 分别覆盖英文图注与出处。
- 打开 `dist/media.html` 可查看登记项、来源、使用位置和未登记的本地文件。可以检索素材键、文件名和版本名。未登记的 CSV 或 SVG 可能是通过代码块直接读取的文件，删除之前要检查源稿。
- 保存后会检查文件、视频封面、扩展名及跨页引用。仅某一版显示的素材也只能在对应版本中引用。登记项即使暂未使用，文件仍须存在。原始清单不会整个嵌入分享版。

## 动态时间控制

在可删去的补充页写一行 `@optional`。它不会改变任何版本的初始页序。用 `@min`、`@only` 控制编译阶段的版本取舍，用 `@optional` 标注现场可以略过的页。

在有目标时长的报告里按 `S`。演讲者窗口会按已用时间、当前页剩余计划和后续页面的时间预算估算是否需要缩短。主持人临时限时，点击「调整剩余时间」，输入 `2:30` 或整数分钟，留空恢复原计划。若有时间缺口，窗口会列出还可略过的页面和可节省时间。到达相邻的可选页时，可以点击按钮跳至下一张保留页，结尾始终保留。系统不会自动跳页。

普通放映按打开演讲者窗口后的时间计时，点击原秒表可以重置。排练按 `R` 开始、暂停和继续，答疑附录单独计时。调整倒计时只改变现场建议，统计仍按原定目标比较。详见[排练统计](rehearsal.md)。

## 双语主稿

`languages` 列表的第一种语言使用原始文件名。默认模板使用中文优先，另生成英文版。`translations.en` 覆盖英文版的标题、作者、机构等信息，正文用 `[[中文 || English]]` 在同一位置维护两种表达。

```markdown
---
title: 研究报告
languages: [zh-CN, en]
translations:
  en:
    title: Research talk
durations: [5, 10]
---
@id question
@chapter [[研究问题 || Question]]

# [[研究问题是什么？ || What is the research question?]]

[[说明研究动机。 || Explain the motivation.]]

>>>
[[这里写中文讲稿。 || Put the English speaker notes here.]]
```

- 整页内容不同时，可以写两页，分别加 `@lang zh` 和 `@lang en`，并复用同一个 `@id`。每个版本内部的页名仍须唯一。配对标记写在单行内，代码块和数学公式保持原文。不同语言的公式注解、表头或图上文字可使用两张语言专用页。
- 在本地放映窗口按 `I` 或点工具栏的语言按钮，会在新标签打开同一时长的另一种语言。相同页名支持定位，缺少对应页名时回到首页。每个版本有自己的排练记录。没有机器翻译，需要自己撰写译文。
- 只制作中文时用 `languages: [zh-CN]`。只制作英文时用 `languages: [en]`。旧稿沿用 `lang`。`npm run release` 会生成所有语言与时长组合，例如 `talk-10min.html`、`talk-en-10min.html` 及各自的 PDF。每个分享文件只包含所选语言和版本。

## 公式逐步推导

````markdown
```derive
steps:
  - tex: 'L(w)=(w-y)^2'
    note: 写出平方损失
  - tex: '\frac{dL}{dw}=<<2(w-y)>>'
    note: 对参数求导
  - tex: 'w^\ast=<<y>>'
    note: 令导数等于零
```
````

`tex` 使用 YAML 单引号保留反斜杠。`<<...>>` 为本步骤的重点项，颜色跟随主题。第一行直接显示，后续按方向键逐步展开，PDF 展示所有步骤。长公式建议拆页，避免缩得过小。

## 三维模型、点云与仿真轨迹

以下示例可直接粘贴到主稿。

````markdown
```scene3d
src: docs/examples/probe.obj
cloud: docs/examples/surface.csv
trajectory: docs/examples/track.csv
follow: true
seconds: 10
angle: 30
elevation: 25
scale: 1
alt: 探头沿起伏表面运动
```
````

- 三类数据可以组合，也可仅提供其中一种。`src` 读取 OBJ 的顶点和多边形面，点云用 `cloud` 指定，CSV 表头为 `x,y,z`。轨迹用 `trajectory` 指定，表头为 `t,x,y,z`。时间戳必须严格递增，省略 `t` 时按行序等间距处理。
- `follow: true` 让模型原点沿轨迹运动。按采样时间线性插值，`seconds` 控制一次播放的时长。未开启跟随时用圆点指示当前位置。`angle`、`elevation` 以度为单位，`scale` 仅缩放 OBJ。
- 拖动旋转，滚轮或加减按钮缩放，双击复位。点播放按钮或拖动时间轴查看仿真。支持离线单文件放映，PDF 显示初始视角与首帧。
- 使用浏览器画布进行正交投影，按深度排序绘制。适合轻量几何与采样数据。暂不读取材质、纹理、骨骼、任意仿真求解器文件或姿态四元数。复杂交叠几何可能有遮挡误差。大网格和稠密点云建议预先简化。公开 HTML 内含实际顶点、坐标和轨迹数据。

## 演讲质量检查

运行 `npm run check` 或 `npm run quality`，然后打开逐页报告 `dist/quality.html`。同时输出 `exports/quality.json`。检查覆盖主稿的全部时长和语言版本。修改内容后重新运行检查，报告顶部有生成时间。

- 素材缺失、无效内链、页面溢出和视频播放失败等错误会阻止正常发布。建议项不阻止发布。
- 提醒阈值为正文约 160 个汉字等效量、正文字号低于 24 px、位图在 1600 × 900 画布上被放大，以及可估算的纯色背景对比度低于 3 或 4.5（按字号区分）。复杂背景、图中标签和公式细节需要人工检查。
- 估时优先用讲稿，缺失时参考页面正文。每分钟按 250 个汉字或 135 个英文词换算。超过页面预算 15% 时提醒。未计入停顿、操作演示或观众互动，请用实际排练校准。

## 升级以前的报告

在解压后的**新版模板目录**中运行以下命令。第一条只列出差异。目标目录必须是模板外的独立副本。

```sh
npm run upgrade -- ../my-talk
npm run upgrade -- ../my-talk --apply
cd ../my-talk
npm ci
npm run build
```

- 支持本项目发布的 v3、v4 和带 `.engine.json` 的后续副本。升级维护 `scripts/`、`theme/`、`tests/`、`docs/` 中的模板文件、依赖配置和启动脚本。不会替换主稿、个人章节、素材、文献库、`media.yml`、`custom.css` 或现有 README。旧稿没有素材清单时可自行新建 `media.yml`。
- 如果目标副本改过受管理的引擎文件，升级会列出冲突并停止写入。保留自定义代码，核对差异后再合并。升级时先在报告同级目录创建隐藏备份，并打印完整路径。`dist/` 和 `exports/` 需在升级或回退后重新生成。
- 回退时回到同一份新版模板目录，运行 `npm run upgrade -- ../my-talk --restore "/实际备份目录"`。回退前检查升级后被改动的文件，避免覆盖新的修改。随后回到报告副本运行 `npm ci` 和 `npm run build`。
