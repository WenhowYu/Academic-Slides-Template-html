---
title: 从采样轨迹到误差分析
event: RESEARCH SLIDES   /   05
lang: zh-CN
theme: light
durations: [8]
file: lab
bibliography: docs/examples/library.bib
---
@layout cover
@outline
@id intro
@time 0:20

# {{title}}

以模拟数据演示三维交互、公式推导和图表引用

**Q**　搜索答疑页　　**U**　返回原位

>>>
所有文献、实验与三维数据均为演示。按 S 后可调整现场剩余时间。

---
@id path
@chapter 三维采样
@tags 点云 轨迹 仿真 OBJ 传感器
@asset flight

# 探头在不同位置离表面有多远？

>>>
按播放，或拖动时间轴。拖动图形旋转相机，滚轮缩放，双击复位。

---
@chapter 误差分析
@id proof
@optional
@tags 公式 MSE 偏差 方差
@credit 方向键逐步展开。高亮项对应当前使用的估计量和假设。

# 平均误差为零，测量就一定准确吗？

```derive
steps:
  - tex: 'e_i = y_i - \hat y_i,\quad <<\bar e>> = \frac{1}{n}\sum_i e_i'
    note: 先计算平均误差
  - tex: '\mathrm{MSE} = \frac{1}{n}\sum_i (<<e_i-\bar e>>+\bar e)^2'
    note: 加减同一个均值
  - tex: '\mathrm{MSE} = <<\frac{1}{n}\sum_i(e_i-\bar e)^2>> + \bar e^2'
    note: 交叉项求和为零
```

---
@id performance
@chapter 对照实验
@tags 精度 对照曲线 误差棒
@asset curve

# 训练后期，两条曲线仍然相差多少？

---
@id interpretation
@label 交叉引用
@time 0:40
@credit 数据、文献与结论仅用于演示。

# 如何判断测量与模型各自的影响？

## 先检查输入

从 [[ref:flight]] 检查探头轨迹是否覆盖待测区域。

+++

## 再看模型表现

对比 [[ref:curve]] 中两条曲线，再用 [[ref:ablation]] 分别检查各模块。

---
@id backup
@appendix
@asset ablation
@tags 消融 ablation 模块 延迟

# 去掉校准模块，性能会怎样变化？

---
@id papers
@layout references

# 参考文献
