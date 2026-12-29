---
title: 图文编辑示例
languages: [zh-CN, en]
durations: [5, 10]
theme: light
file: demo
---
@id result
@format {"zh-CN":{"title":{"runs":[{"start":5,"end":11,"color":"#b4452c","bold":true,"italic":true,"underline":true}]}}}
@layout split
@chapter [[实验结果 || Results]]
@image assets/curve.svg
@alt [[误差曲线 || Error]]
@caption [[图 1　模拟数据下的训练误差 || Figure 1. Training error on simulated data]]
@credit [[本页数字均为演示数据。 || All values are illustrative.]]

# [[训练误差在第 30 轮后趋于稳定 || Error levels off after 30 epochs]]

## [[模型对比 || Model comparison]]

[[实验组误差 || Our method]]　**8%**

[[对照组误差 || Baseline]]　**14%**

>>>
选中「第 30 轮」切换颜色或 B、I、U。拖动右侧图，拉四角等比缩放。

---
@id compare
@layout compare
@chapter [[对照分析 || Comparison]]

# [[两组实验的改善幅度有何不同？ || How do the two experiments compare?]]

## [[实验 A || Experiment A]]

![训练误差](assets/curve.svg)

+++

## [[实验 B || Experiment B]]

![训练误差](assets/control.svg)

>>>
两张 Markdown 图片可以分别调整。

---
@id background
@layout closing
@min 10
@chapter [[讨论 || Discussion]]
@image assets/control.svg

# [[讨论与提问 || Discussion]]

[[模拟数据，仅用于排版演示。 || Simulated data for the layout demo.]]
