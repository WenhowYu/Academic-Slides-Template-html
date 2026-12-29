---
title: 学术报告工具演示
subtitle: 用一组模拟实验，试用图表、文献和现场讲解工具
theme: light
lang: zh-CN
bibliography: docs/examples/library.bib
event: Research Slides   /   03
file: features
---
@layout cover
@outline
@id start

# {{title}}

{{subtitle}}

**→**　开始试用　　**T**　切换主题

---
@id design
@chapter 实验设计
@credit 本演示的文献与数据均为虚构示例。

# 如何公平地比较两种模型？

## :icon[flask-conical] 对照条件

两组使用相同的训练数据和测试划分，唯一的差别是是否启用新模块。[@protocol]

+++

## :icon[chart-no-axes-combined] 评估指标

每隔 10 轮测一次准确率，记录均值和标准差，观察训练后期的波动。[@curve]

>>>
用 T 打开主题选择器。两个图标和文献编号都由 Markdown 渲染。

---
@id pipeline
@credit 点击模块或按 → 逐步讲解。选中后可放大局部，点击 ↺ 恢复全图。

# 一次实验从原始信号走到评估结果

```vector
src: docs/examples/pipeline.svg
alt: 采集信号、提取特征、对照评估三个阶段
steps:
  - [sample-set, 输入]
  - [encoding, 表示]
  - [results, 输出]
```

---
@chapter 数据图表
@id curve
@cite curve
@credit 模拟数据 · 误差棒表示 ±1 个标准差。点图例隐藏或恢复曲线。

# 两条学习曲线在第几轮拉开差距？

```plot
csv: docs/examples/curve.csv
x: Epoch
xlabel: 训练轮数
ylabel: 准确率 (%)
domain: [45, 95]
series:
  - { y: Model, label: 完整模型, error: SD }
  - { y: Baseline, label: 基线 }
```

---
@id groups
@credit 模拟数据 · 柱状图以零为基线。悬停在柱形上可查看数值。

# 噪声增强时，两组精度下降的幅度相同吗？

```plot
type: bar
rows:
  - [噪声强度, 完整模型, 基线]
  - [无, 87.5, 76]
  - [弱, 83, 73]
  - [中, 78, 65]
  - [强, 72, 52]
x: 噪声强度
ylabel: 准确率 (%)
domain: [0, 100]
series: [完整模型, 基线]
```

---
@id efficiency
@credit 模拟数据 · 每个点代表一次不同的实验配置。

# 精度提升需要付出多大延迟代价？

```plot
type: scatter
rows:
  - [ms, A, B]
  - [11, 78, 72]
  - [12, 80, 76]
  - [12, 82, 74]
  - [13, 84, 78]
  - [14, 86, 81]
  - [15, 87, 82]
  - [16, 87, 83]
x: ms
xlabel: 延迟 (ms)
ylabel: 准确率 (%)
series: [A, B]
```

---
@id ablation
@credit 模拟数据 · ↑ 取最大值，↓ 取最小值，并列最优同时标出。

# 哪个模块带来的增益更大？

```ablation
csv: docs/examples/ablation.csv
best:
  准确率 (%): max
  延迟 (ms): min
```

---
@id tools
@chapter 现场讲解
@layout rows
@takeaway [回到学习曲线练习标注](#curve)　　[查看参考文献](#refs)

# 在放映时标出关键证据

1. **:icon[pointer] P　激光笔** 移动指针，指出两条曲线开始分离的位置。
2. **:icon[pen-line] D　画笔** 圈出关键点。E 擦除一笔，Z 撤销，Y 重做。
3. **:icon[palette] T　主题** 选择适合投影环境的配色。Esc 退出当前工具。

---
@id refs
@appendix
@layout references
@theme paper
@credit 虚构条目，仅示范排版。本页通过 @theme paper 固定为纸张主题。

# 参考文献
