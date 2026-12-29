# 写作与排版手册

[返回快速开始](../README.md)　 /　 本地版式库 `dist/layouts.html`　 /　 [查看片段源码](layouts.md)　 /　 [科研组件与放映工具](features.md)

[多时长版本与排练](rehearsal.md)包含 `durations`、`@min`、`@only`、`@time`、`@weight` 的示例和排练统计说明。

[v5 进阶手册](advanced.md)介绍双语写作、素材清单、公式推导、三维演示、答疑、控时、检查和升级。

## 一页的结构

把下面的片段粘到 [slides.md](../slides.md) 里。保留独占一行的分页线，每页在指令后写一行 `# 标题`。页面内用 `##` 或 `###` 写小标题。

```markdown
---
@id evidence
@chapter 证据
@label 对比实验
@takeaway 一句话概括这一页的结论。

# 这组证据能说明什么？

## 已有方法

左栏文字

+++

## 本文方法

右栏文字

>>>
这里写演讲提示。直到下一页开始都属于讲稿。
```

- `@id evidence` 给页面命名。用 `[查看证据](#evidence)` 从其他页跳过来。页名以英文字母开头，使用英文、数字、短横线或下划线，整份稿内唯一。按名称引用能适应插页和调序。`#3` 也能跳到第 3 页，按编号写的链接要自行核对。
- `@chapter` 沿用到下一章，自动生成页脚导航。封面加 `@outline` 会显示可点击的正文目录，目录较长时可删除该指令。`@label` 只更改当前页眉题。
- `@steps` 让每栏列表第一项直接可见，后续逐条展开。也可以在正文写 `<span class="fragment">下一步显示</span>`。PDF 显示全部步骤。
- `@appendix` 从当前页开始单独计算附录页数，后面所有页面都属于附录。主稿中可用 `[返回讨论](#end)` 这样的链接返回。删除或改名时同时更新引用。
- `@draft` 单独放在页首。草稿不参与编译，其他页面指向它的链接会报错。
- `@credit` 写出处，`@caption` 写图注，`@alt` 写替代文本。`@takeaway` 写结论或返回链接。

## 常用版式

在页首指定 `@layout 版式名`。常用片段可从版式库直接复制。

| 版式 | 适合的内容 |
| --- | --- |
| `cover` | 封面。第一段是副标题，第二段是署名。可用 `<br>` 主动换行，加 `@class light-cover` 切换浅色极简封面 |
| `plain` | 默认正文或表格。`+++` 独占一行可将正文分成左右双栏卡片 |
| `metrics` | 核心指标 KPI 卡片页。用无序列表 `- **94.2%** 说明` 展示 2–4 个大号定量指标 |
| `cards` | 多维卡片网格（2/3/4 卡片）。加 `@class numbered` 自动编号；加 `@class matrix` 变身 2×2 对比矩阵并突出末格 |
| `highlight` | 焦点结论分栏。`+++` 左侧为深色核心数字/结论卡，右侧为结构化证据列表，加 `@class reverse` 左右互换 |
| `timeline` | 水平流程或演进路线图。用 `1. **阶段** 说明` 生成带连线节点的横向时间轴 |
| `rows` | 纵向编号步骤条，每项写成 `1. **短标题** 说明`，相邻项之间不空行 |
| `quote` | 大字号学术引言、核心洞见或中心论断页，用 `>` 区块引用书写 |
| `theorem` | 形式化定理、假设或定义框架。单栏或 `+++` 双栏（左定理框、右直观解释与边界条件） |
| `split` | 左文右图或视频。用 `@class reverse` 左右互换 |
| `wide` | 单张大图或宽屏视频 |
| `compare` | 用 `+++` 分栏，每栏放 Markdown 图片及说明 |
| `gallery` | 多图结果画廊（3 图并排或 2×2 网格），每项写成 `- ![描述](路径) **标题** 说明` |
| `focus` | 核心公式、目标函数或单条主结论 |
| `references` | 自动排版已引用的文献，每页最多 4 条，详见[引用方法](features.md) |
| `chapter` / `closing` | 分节、结束与讨论。可选媒体背景或 `@class light-cover` |

在 YAML 开头用 `theme: light` 设置主题，支持 `light`（松绿雅白）、`cobalt`（瑞士钴蓝）、`paper`（典雅书卷）、`slate`（极简瑞士）、`sage`（莫兰迪青）、`oxford`（学院藏青）、`dark`（曜石暖铜）和 `ocean`（深海极光）共八套主题。单页可写 `@theme paper`，切换时可删除 `accent` 让模板自动选择对应的强调色。自选颜色时使用引号，如 `accent: "#0b6b58"`。浅色主题的深色封面使用适合深底的强调色。`lang: en` 可切换播放器提示为英文。`file` 是导出文件名，不加扩展名。可以自定义更多字段，用 `{{author}}` 这样的写法插入正文。

单页使用 `@class compact` 可压缩表格与正文；长标题封面可用 `@class long-title`；需要亮底封面可用 `@class light-cover`。在 [custom.css](../custom.css) 里添加样式即可覆盖默认值。文本过多时建议先拆成两页。

## 论文图和演示视频

```markdown
---
@layout split
@image assets/poster.jpg
@video assets/demo.mp4
@caption 图 1　实验过程回放
@credit 图片和视频的来源

# 实验过程

在这里说明观众需要观察的关键现象。
```

把相应素材放入 `assets/`。只放静态图就删除 `@video`。使用视频时保留 `@image` 作为加载前、总览、演讲者窗口和 PDF 的静态封面。默认静音循环播放，离开页面会暂停。推荐 H.264 MP4、PNG、JPEG、SVG 或 WebP。封面、分节和结束页可直接使用背景图或视频，用 `@position 50% 35%` 指定取景中心。

双栏图使用 `![图注](assets/figure.png)`。路径中有空格时，Markdown 图片可写 `![图注](<assets/图 1.png>)`，指令可直接写 `@image assets/图 1.png`。请把外部图片下载到本地后引用。打包器检查常规图片、音视频的 `src` 和 `poster`，自定义 iframe、CSS 背景和外部嵌入不在自动离线打包范围内。只构建自己信任的 HTML。

## 科研图标、SVG 和图表

打开科研图标库 `dist/icons.html`即可搜索和复制 `:icon[atom]` 等片段。使用 `vector` 做 SVG 分步高亮和局部放大，`plot` 画带误差棒的折线、散点与分组柱状图，`ablation` 排版消融实验表。详见[组件手册](features.md)和[完整示例](examples/features.md)。

## 公式和交互数据

行内公式写 `$p_i$`。独立公式由单独成行的 `$$` 包围，使用 KaTeX。

```text
$$
J_i=d_i+\lambda p_i
$$
```

用 `bars` 代码块绘制非负条形图，`model` 代码块加入可拖动的线性参数。它们均为项目自定义的 Markdown 扩展。

````markdown
```model
label: 参数 x
min: 0
max: 50
step: 1
value: 10
best: min
decimals: 1
rows:
  - [方案 A, 10, 2]
  - [方案 B, 30, 1]
```
````

每行依次为名称、截距和斜率，结果等于截距加上斜率乘以滑块数值。`best: min` 或 `best: max` 标出极值。静态条形图直接写 `[名称, 数值]`。坐标尺度跟随当前最大值变化，跨参数比较时以显示数值为准。复杂统计图请使用论文原图。

## 文献与长报告

在 [references.yml](../references.yml) 中定义可重复使用的短引。每个键对应一行 Markdown 文本。

```yaml
method: "[作者，研究方法，年份](https://example.org/method)"
data: "数据集名称与版本"
```

在需要的位置写 `@cite method, data`，短引会显示在该页底部。缺少文献键时，预览会指出出错的文件与段落。只用一次的出处可以写 `@credit`。也可在 [references.bib](../references.bib) 放入 BibTeX，用 `[@key]` 在正文引用。文献表分页和多文献库设置见[组件手册](features.md)。

长报告可以按需拆分，先在 `sections/` 下创建 `method.md`，再把下列内容作为独立的一段放进主稿。

```markdown
---
@include sections/method.md
---
```

章节文件从第一页指令或标题开始，不重复写 YAML。内部多页仍用 `---` 分隔。文件名使用英文、数字、短横线或下划线。章节共用主稿变量、章节顺序和页名空间，只在主稿里写 `@include`。没有引入的章节不会出现在报告中。
