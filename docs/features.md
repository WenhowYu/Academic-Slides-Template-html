# 学术报告组件与放映工具

[入门教程](getting-started.md) · [查看演示源码](examples/features.md) · [写作手册](authoring.md) · [时长与排练](rehearsal.md)

解压完整包或运行 `npm run build` 后，在 `dist/` 中打开 `features.html` 试用 9 页交互演示，`layouts.html` 用于复制版式，`icons.html` 用于挑选图标。

演示用的文献和数值都是虚构的。它们保存在 `docs/examples/`，没有写进默认稿。下文中的文件路径都从项目根目录算起。可以直接复制示例到 `slides.md`，再把路径换成自己的文件。

## 1　用 BibTeX 管理引文

将文献管理器导出的 BibTeX 保存为 UTF-8 编码的 [references.bib](../references.bib)。例如，下面这条虚构记录的引用键是 `demo2025`。

```bibtex
@article{demo2025,
  author  = {Chen, Lin and Lee, Wei},
  title   = {A Demonstration of Learning Curves},
  journal = {Example Journal},
  year    = {2025}
}
```

在正文写 `[@demo2025]` 会生成上标编号和页脚短引。在页首写 `@cite demo2025` 只生成页脚短引。多条用逗号隔开，例如 `@cite method, data`。以下两页分别展示正文引用和自动文献表。可以把文献表放在已有附录的末尾。

```markdown
---
# 如何报告不同轮次的波动？

展示每轮的均值和标准差。[@demo2025]

---
@appendix
@layout references
@id bibliography

# 参考文献
```

- 页脚和文献表按首次引用顺序编号。同一页重复引用只生成一条短引。页首的 `@cite` 按书写顺序先处理。
- 文献表仅列出使用过的条目，每页最多 4 条。超长标题可先用 `npm run check` 检查。设置了 `@id bibliography` 时，后续页名依次为 `bibliography-2`、`bibliography-3`。没有引用时，删去文献表页即可。
- 使用固定的紧凑排版，包含标题、作者、期刊或会议、年份。作者最多列出前五位，超出后加 et al.。有 DOI 时链接到 DOI，否则使用 HTTP(S) 网址。没有集成 CSL 样式编辑或联网补全。
- 讲稿、代码块和 `@draft` 内的引用不会进入文献表。单文件 HTML 中不嵌入原始文献库、摘要、附件路径或 BibTeX 笔记。
- [references.yml](../references.yml) 继续支持手写短引。两类文件共用引用键，重复键和不存在的键都会在构建时提示。
- 多文献库可在主稿开头的 YAML 里加入 `bibliography: [references.bib, refs/project.bib]`。显式列表会取代默认设置。编辑时建议把分库放在 `refs/` 以便预览自动刷新。

## 2　插入科研图标

打开离线图标库 `dist/icons.html`，按分类挑选或输入关键词，单击后把片段贴入正文、标题、图注或结论。中文检索覆盖精选图标，英文可以搜索完整的 Lucide 目录。只把当前使用的 SVG 编进报告。图标跟随字号和主题的强调色，配合文字使用。

```markdown
## :icon[microscope] 测量方法

:icon[database] 数据集　　:icon[brain-circuit] 模型　　:icon[chart-line] 结果
```

若要为所有图标改色，可在 `custom.css` 中写 `.sheet .lucide { color: currentColor }`。

## 3　让 SVG 随讲解逐步高亮

导出 SVG 时保留分组和 ID。例如在绘图软件中给两组对象指定 `input` 和 `encoder`，导出后检查文件中有 `<g id="input">` 与 `<g id="encoder">`。下面的示例可以直接复制，使用的是[随包的图](examples/pipeline.svg)。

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

- `steps` 中每行先写 SVG 元素 ID，后写按钮文字。只淡化列在步骤里的其他组，保持公共坐标轴和连接线可见。
- `←` 和 `→` 后退、前进。也可直接点图或步骤名。选中后点「放大」查看局部，`Esc` 缩回，`↺` 返回全图。PDF 始终从全图生成。
- 自己的图建议放在 `assets/`，保留 `viewBox` 和行内样式。使用自己信任的静态 SVG。脚本、外链、动画和 `foreignObject` 不受支持。嵌入的图形与隐藏内容也会进入分享版，发布前请检查源文件。
- 没有分组 ID 的普通 SVG 可以和 PNG 一样用 `![描述](assets/figure.svg)` 插入，放映时点击图片查看大图。

## 4　激光笔和现场批注

| 快捷键 | 放映动作 |
| --- | --- |
| `P` | 移动激光点，适合指出图中位置 |
| `D` | 自由画线，底部工具条可换颜色、调整笔宽 |
| `E` | 橡皮擦，划过一笔即可整笔删除 |
| `Z` / `Y` | 在批注工具打开时撤销或重做 |
| `C` | 在批注工具打开时清空当前页，可撤销 |
| `Esc` | 退出当前工具，恢复点击图表与链接 |

可以用鼠标或触控笔操作。翻页后每页保留自己的笔迹。一个页面的分步显示共用一层笔迹，重新缩放 SVG 后可用 `C` 清除旧标记。演讲者窗口在落笔结束后更新。批注和图例状态只保存在当前放映窗口，刷新、保存触发热更新或关闭页面后消失。HTML 和 PDF 导出都从稿件重新生成。

## 5　设置主题

修改 `slides.md` 开头 YAML 的 `theme` 字段即可设置整份报告。按 `T` 打开预览菜单，只影响本次放映。要固定某一页，在该页 `# 标题` 前加 `@theme paper`，切换全稿主题时该页会保留自己的设置。

| 名称 | 正文效果 |
| --- | --- |
| `light` | 松绿雅白：暖白画廊底、白卡片、深松绿强调色，模板默认 |
| `cobalt` | 瑞士钴蓝：冷白瓷底、深海军蓝文字、克莱因钴蓝强调色 |
| `paper` | 典雅书卷：暖米宣纸底、绛红强调色、衬线标题（宋体/Georgia） |
| `slate` | 极简瑞士：冷灰白底、炭黑文字、瑞士靛蓝强调色 |
| `sage` | 莫兰迪青：浅雾青灰底、森林松青强调色、暖陶土辅色 |
| `oxford` | 学院藏青：暖象牙亚麻底、牛津藏青强调色、衬线标题与古铜金封面点缀 |
| `dark` | 曜石暖铜：深炭曜石底、浮层卡片、暖铜橙强调色 |
| `ocean` | 深海极光：北欧午夜蓝底、深海青绿强调色 |

可在 YAML 添加 `accent: "#006956"` 自定义默认主题的正文强调色。封面、分节、结束页使用适合深底的独立颜色。需要修改单套主题时，在 `custom.css` 中覆盖变量，例如 `[data-theme="paper"] { --accent: #843420 }`。

## 6　用 CSV 生成科研图表

[折线示例数据](examples/curve.csv)的首行是 `Epoch,Baseline,Model,SD`。每个点的误差棒显示 `Model ± SD`，`SD` 应是你已计算好的非负数值。图表只负责显示，不会代算统计量。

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

- `type` 可选 `line` 折线、`scatter` 散点、`bar` 分组柱状图。支持 1 至 5 组序列。折线按数值横轴排序，散点允许重复横坐标，柱状图的横轴可以是文本。
- `domain` 指定纵轴范围，省略时自动计算。手动设置需要覆盖所有值和误差，柱状图还需要包含零。点击图例可隐藏或恢复某组，至少保留一组。指针停在数据点上可查看数值。
- 数据源在 `csv` 和 `rows` 中二选一。`rows` 是含表头的二维列表，适合少量数据，详见[版式片段](layouts.md)。列名要与表头一致，数值列不要附带单位。只在轴标题中标出单位。
- [消融表示例](examples/ablation.csv)使用 `best` 为不同列选择最优方向。并列最优会同时强调。可选 `columns` 字段用于指定要显示的列及其顺序。

````markdown
```ablation
csv: docs/examples/ablation.csv
best:
  准确率 (%): max
  延迟 (ms): min
```
````

图表以矢量形式写进 HTML。公开文件中可以读取图中的数值，隐藏图例不会删除数据。导出 PDF 时展示所有序列。
