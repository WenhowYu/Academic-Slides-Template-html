# 科研组件与放映工具

[从零开始](getting-started.md) · [演示源码](examples/features.md) · [写作与排版](authoring.md) · [多时长与排练](rehearsal.md)

除了基础文字与图片，学术报告往往离不开引文管理、矢量结构图拆解、带误差棒的数据曲线、消融对比表，以及现场讲解时的激光笔与圈画。本手册涵盖 Research Slides 内置的全部科研组件与放映工具。

> **先体验再照抄**：解压完整包或运行 `npm run build` 后，打开 `dist/features.html` 即可试用 9 页交互演示，打开 `dist/layouts.html` 复制版式，打开 `dist/icons.html` 挑选离线图标。下文示例的数据与文献均存放在 `docs/examples/`，均为虚构演示内容，复制后替换为自己的路径即可。

---

## 1. 用 BibTeX 自动管理引文与文献表

把文献管理软件（Zotero、EndNote、Google Scholar 等）导出的 BibTeX 条目保存为 UTF-8 编码的 [references.bib](../references.bib)，例如：

```bibtex
@article{demo2025,
  author  = {Chen, Lin and Lee, Wei},
  title   = {A Demonstration of Learning Curves},
  journal = {Example Journal},
  year    = {2025}
}
```

- **正文引用**：写 `[@demo2025]`，自动生成上标编号 `[1]` 与页脚短引。
- **仅列页脚短引**：在页首写 `@cite demo2025`（多条用逗号分隔，如 `@cite method, data`）。
- **自动生成文献表**：在附录末尾放一页 `@layout references`，模板会自动列出整场报告实际引用过的条目：

```markdown
---
# 如何报告不同轮次的波动？

展示每轮评估的均值与标准差。[@demo2025]

---
@appendix
@layout references
@id bibliography

# 参考文献
```

### 排版与隐私细节

- **按首次引用顺序编号**：同一页重复引用同一文献只生成一条页脚短引；页首 `@cite` 优先于正文顺序编号。
- **自动分页**：每页最多排 4 条以保证远排听众清晰可读；若设置了 `@id bibliography`，后续分页自动命名为 `bibliography-2`、`bibliography-3`（超长标题建议用 `npm run check` 检查是否溢出）。
- **紧凑学术格式**：展示标题、作者（超过 5 位自动缩写为 `et al.`）、期刊/会议与年份，有 DOI 自动链接至 DOI，否则链接至 HTTP(S) 网址。
- **严格过滤私有字段**：讲稿、代码块与 `@draft` 页里的引用不会进入文献表；导出单文件 HTML 时**绝不会**嵌入原始 `.bib` 里的未引用条目、摘要（`abstract`）、本地附件路径（`file`）或个人笔记。
- **多文献库与手写短引混用**：可在 [references.yml](../references.yml) 手写短引，与 BibTeX 共用键空间（重名或缺失会在构建时直接报错）。多份 `.bib` 可在 YAML 中指定 `bibliography: [references.bib, refs/project.bib]`（分库放进 `refs/` 支持热刷新）。

---

## 2. 离线科研图标（Lucide）

打开 `dist/icons.html` 即可按学科分类浏览或用中英文关键词检索图标（中文覆盖常用科研词条，英文覆盖完整 Lucide 图标库）。点击任意图标即可复制 `:icon[名称]` 片段，直接粘贴进标题、卡片、正文或图注：

```markdown
## :icon[microscope] 测量方法

:icon[database] 数据集　　:icon[brain-circuit] 模型　　:icon[chart-line] 结果
```

系统只会把报告中实际用到的 SVG 编入产物，保持文件轻量。图标默认继承文字大小与当前主题的强调色；如需改为跟随正文文字颜色，在 `custom.css` 添加 `.sheet .lucide { color: currentColor }` 即可。

---

## 3. SVG 分步高亮与局部放大（`vector`）

讲模型架构图或实验流程图时，一次性抛出整张复杂图很容易让听众迷失。用绘图软件导出 SVG 时，只要给关键模块保留分组与 `id`（例如 `<g id="input">`、`<g id="encoder">`），就可以按讲解节奏逐步聚焦，并随时放大查看局部：

````markdown
```vector
src: docs/examples/pipeline.svg
alt: 从采集信号到提取特征和对照评估
steps:
  - [sample-set, 输入]
  - [encoding, 表示]
  - [results, 输出]
```
````

- **逐步聚焦**：`steps` 每行写 `[SVG 元素 ID, 按钮标签]`。高亮某一模块时，其余列在 `steps` 里的模块自动淡化，而公共坐标轴、外框与连接箭头保持清晰可见。
- **现场操控**：按 `←` / `→` 依次推进，也可以直接点击图上模块或底部标签按钮；选中某一步后点「放大」即可全屏特写该区域，按 `Esc` 缩回，点 `↺` 复位全图。导出 PDF 时始终呈现完整全图。
- **素材规范**：自己的分组 SVG 建议放进 `assets/`，保留 `viewBox` 与静态样式；出于离线安全考虑，不支持脚本、外链、动画和 `foreignObject`。无需分步高亮的普通 SVG 直接用 `![描述](assets/figure.svg)` 插入即可。

---

## 4. 激光笔与现场批注

放映时可以随时用鼠标或触控笔在幻灯片上指点圈画，无需切换到第三方白板软件：

| 快捷键 | 功能说明 |
| --- | --- |
| `P` | 打开激光笔，用醒目红点指出图表关键位置 |
| `D` | 自由画笔，底部工具条可切 4 种颜色与 3 档笔宽 |
| `E` | 橡皮擦，划过线条即可整笔擦除 |
| `Z` / `Y` | 批注模式下撤销或重做 |
| `C` | 清空当前页所有笔迹（可撤销） |
| `Esc` | 退出激光笔/批注模式，恢复正常点击图表与链接 |

每页独立保留自己的笔迹，同一页的多个分步共用同一层画布，且在落笔后会自动同步到演讲者视图。所有批注仅存在于本次放映会话中，刷新或重新构建后清空，绝不污染源稿与导出文件。

---

## 5. 8 套精选学术主题

在 `slides.md` 顶部 YAML 中修改 `theme` 即可切换整份报告的视觉风格；放映中按 `T` 可临时试看全部 8 套主题（仅影响当前放映窗口）。如需锁定某几页使用独立配色（例如让文献页呈现书卷风），在页首加 `@theme paper` 即可：

| 主题名 | 风格与适用场景 |
| --- | --- |
| `light` | **松绿雅白**（默认）：暖白画廊底、白卡片、深松绿强调色，通用且久看不累 |
| `cobalt` | **瑞士钴蓝**：冷白瓷底、海军蓝正文、克莱因钴蓝强调色，适合工程与计算机报告 |
| `paper` | **典雅书卷**：暖宣纸底、深酒红强调色、衬线标题，适合人文社科与综述报告 |
| `slate` | **极简瑞士**：冷灰白底、炭黑正文、瑞士靛蓝强调色，利落克制 |
| `sage` | **莫兰迪青**：浅雾青灰底、森林松青与暖陶土辅色，柔和自然，适合生医与环境领域 |
| `oxford` | **学院藏青**：暖象牙亚麻底、牛津藏青、衬线标题与古铜金封面点缀，庄重大气 |
| `dark` | **曜石暖铜**：深炭曜石底、柔和暗卡片、暖铜橙强调色，适合暗厅或大屏放映 |
| `ocean` | **深海极光**：北欧午夜蓝底、青绿高光，冷静沉稳 |

想在默认主题上微调主色，可在 YAML 中设置 `accent: "#0b6b58"`（深色封面会继续自动选用适配深底的亮色强调）。如需仅改动某套主题的配色，可在 `custom.css` 中覆盖变量，例如 `[data-theme="paper"] { --accent: #843420 }`。

---

## 6. CSV 科研图表（`plot`）与消融实验表（`ablation`）

### 折线图、柱状图与散点图（`plot`）

只要准备好标准 CSV（例如 [curve.csv](examples/curve.csv)，首行表头 `Epoch,Baseline,Model,SD`），就能直接生成带 ±SD 误差棒、可点击图例开关曲线的矢量图表：

````markdown
```plot
csv: docs/examples/curve.csv
type: line
x: Epoch
xlabel: 训练轮数
ylabel: 准确率 (%)
domain: [45, 95]
series:
  - { y: Model, label: 完整模型, error: SD }
  - { y: Baseline, label: 基线 }
```
````

- **三种图型**：`type` 可选 `line`（折线，默认）、`bar`（分组柱状图）或 `scatter`（散点图），支持 1 至 5 组序列。折线按横坐标自动排序，散点支持重复横坐标，柱状图横轴支持中文或文本类别。
- **纵轴范围与误差棒**：`domain` 省略时自动计算；手动指定时需完整覆盖所有数据及误差棒范围（柱状图还须包含 `0`）。工具只负责准确绘制已计算好的非负误差值，不代算统计量。
- **内联数据**：数据量较小时，可直接用含表头的二维数组 `rows` 替代 `csv`（详见 [版式源码](layouts.md)）。数值列保持纯数字，把单位写在 `xlabel` / `ylabel` 中即可。
- **现场交互**：放映时点击图例可随时隐藏或恢复任意曲线（至少保留一条），悬停在数据点或柱形上可查看精确数值；导出 PDF 时自动展开全部序列。

### 消融实验表（`ablation`）

给表格指定每一列的最优方向（`max` 自动加 `↑`，`min` 自动加 `↓`），模板会自动为每列的最优值（含并列最优）加上醒目高对比徽章，也可用 `columns` 自定义列显示顺序：

````markdown
```ablation
csv: docs/examples/ablation.csv
best:
  准确率 (%): max
  延迟 (ms): min
```
````

> **数据透明度提醒**：`plot` 与 `ablation` 会以矢量 SVG/HTML 形式直接写入页面，导出单文件 HTML 后源码中可读到对应数值（隐藏图例仅切换显示状态，不会删掉数据）。
