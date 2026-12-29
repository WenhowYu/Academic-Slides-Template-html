@layout cover
@outline

# {{title}}

{{subtitle}}

**{{author}}**　 /　 {{affiliation}}

---

@layout cover
@class light-cover
@outline

# {{title}}

{{subtitle}}

**{{author}}**　 /　 {{affiliation}}

---

@layout chapter
@label 第二部分

# 方法与实验设计

从理论建模到跨场景对照验证

---

@layout closing
@label Q & A

# 感谢聆听

欢迎提问与交流讨论

**{{author}}**　 /　 {{affiliation}}

---

@layout metrics
@label 核心发现
@takeaway 新方法在精度、推理速度与显存开销三个维度同时实现显著提升。

# 三项关键定量突破

- **94.2%** 跨场景测试集平均准确率，较最优基线提升 +4.8%
- **3.4×** 端到端单卡推理加速，满足实时在线反馈需求
- **−42%** 峰值显存占用，支持更长时序窗口与更大批量

---

@layout cards
@label 核心贡献
@steps

# 本研究的三项核心贡献

- **:icon[cpu] 统一架构** 将多模态编码与物理守恒约束融合在同一端到端框架中，消除级联误差。
- **:icon[layers] 高效采样** 设计自适应重要性采样策略，将训练所需标注样本量降低至原有三分之一。
- **:icon[shield-check] 理论保证** 给出非平稳噪声下的非渐近收敛上界，并在四类真实基准中验证。

---

@layout cards
@class numbered
@label 研究框架

# 从问题建模到系统落地的四个模块

- **数据表征** 统一不同采样频率与传感器噪声的输入格式，减少预处理失真。
- **物理先验** 在隐空间中嵌入守恒约束，限制模型输出落在可行域内。
- **不确定性校准** 对分布外样本给出可靠置信区间，辅助下游决策。
- **轻量化部署** 通过算子融合与低精度量化，在边缘端保持毫秒级响应。

---

@layout cards
@class matrix
@label 方法定位

# 现有范式与本文方法的四维对比

- **传统数值仿真** 物理一致性高且可解释性强，但单次求解耗时高，难以用于实时闭环。
- **经验代理模型** 推理速度极快、部署门槛低，但在分布外工况下误差迅速发散。
- **端到端黑盒网络** 依赖海量标注数据，边界条件与物理守恒律难以显式保证。
- **本文方法 · 物理残差网络** 将可微物理残差嵌入轻量主干，兼顾跨工况泛化与毫秒级实时性。

---

@layout highlight
@label 核心结论

# 为什么物理残差能显著压低泛化误差？

**−63%**

跨分布测试集上的均方根误差降幅，且无需目标域微调

+++

- **结构正则化** 守恒约束直接剔除非物理解空间，大幅降低有效假设复杂度。
- **低样本高效** 仅使用 20% 标注数据即可追平全监督基线的测试表现。
- **零部署开销** 物理先验仅在训练目标中起作用，推理阶段结构保持极简。

---

@layout plain
@label 研究背景
@takeaway 什么样的对照实验可以干净地区分两种解释？

# 研究问题与假设

## 已有解释

简述最接近这项工作的研究，指出在标准条件下已验证的规律与性能上限。

+++

## 新的假设

指出既有解释尚未覆盖的边界条件，并说明本研究拟采用的检验策略。

>>>
在这里写本页讲稿。

---

@layout plain
@label 实验设计

# 如何公平地比较两种模型？

## :icon[flask-conical] 对照条件

两组使用相同的训练数据和测试划分，唯一的差别是是否启用新模块。

+++

## :icon[chart-no-axes-combined] 评估指标

每隔 10 轮测一次准确率，记录均值和标准差，观察训练后期的波动。

---

@layout quote
@label 核心洞见

# 一句话看清问题本质

> 预测误差的主要来源并非模型容量不足，而是训练分布与真实测量之间的结构性偏移。

— 基于 12 组跨设备对照实验的统一归因结论

---

@layout timeline
@label 研究演进
@steps

# 方法范式的四个演进阶段

1. **2019 · 规则驱动** 依赖人工特征与机理规则，跨场景迁移成本高。
2. **2022 · 端到端学习** 深度网络显著提升精度，但缺乏物理可解释性。
3. **2024 · 大规模预训练** 通用表征改善泛化能力，但推理延迟急剧上升。
4. **本文 · 轻量物理先验** 在毫秒级延迟下兼顾跨分布稳健性与可校准误差。

---

@layout rows
@label 研究设计
@steps

# 三步完成实验验证

1. **数据采集** 在四种代表性工况下采集原始观测，按独立实验批次划分训练与测试集。
2. **模型训练** 固定随机种子与计算预算，统一比较基线、消融变体与完整方法。
3. **统计检验** 报告五次重复实验的均值、标准差与效应量，检验差异的统计显著性。

---

@layout split
@image assets/figure.png
@alt 图像内容的文字说明
@caption 图 1　实验装置与信号采集流程
@credit 图片来源

# 实验设置

## 读图提示

- **关键区域** 指出图中的核心组件及其物理连接关系。
- **控制变量** 说明哪些环境参数在全流程中保持恒定。

---

@layout split
@class reverse
@image assets/architecture.png
@alt 模型结构示意图
@caption 图 2　双分支编码与残差融合结构
@credit 图片来源

# 整体网络架构

## 设计要点

- **左侧主干** 负责提取高维时空表征。
- **右侧残差支路** 显式施加物理守恒与平滑性约束。

---

@layout wide
@image assets/poster.jpg
@video assets/demo.mp4
@caption 图 3　闭环实验过程回放（2× 播放速度）
@credit 视频来源

# 实验过程回放

---

@layout compare
@label 对照分析
@takeaway 新方法有效消除了边界伪影，同时保持细节清晰度。

# 两组结果有何直观差异？

![对照组](assets/before.png)

**对照组**　高噪声区域出现明显模糊与偏移

+++

![实验组](assets/after.png)

**本文方法**　边界锐利，关键结构完整保留

---

@layout gallery
@label 定性结果
@takeaway 在低信噪比、强遮挡与快速运动三种条件下均保持稳定重建。

# 多工况视觉效果对比

- ![原始输入](assets/sample-1.png) **原始输入** 含高强度传感器随机噪声
- ![基线方法](assets/sample-2.png) **基线结果** 边缘细节流失并出现局部振铃
- ![本文方法](assets/sample-3.png) **本文方法** 结构清晰且纹理保真度更高

---

@layout focus
@label 数学模型

# 目标函数

$$
\hat{\theta}=\underset{\theta}{\arg\min}\;
\frac{1}{n}\sum_{i=1}^{n}\bigl(y_i-f_\theta(x_i)\bigr)^2 + \lambda\,\mathcal{R}(\theta)
$$

模型根据输入 $x_i$ 预测观测值 $y_i$，并通过正则项 $\mathcal{R}(\theta)$ 约束解空间的物理一致性。

---

@layout theorem
@label 理论保证
@takeaway 当采样满足受限等距条件时，估计误差以高概率收敛至极小极大最优速率。

# 定理 1（非渐近误差上界）

## 形式化陈述

$$
\mathbb{E}\bigl[\|\hat{\theta}-\theta^\star\|_2^2\bigr] \le C\,\frac{s\log(d/s)}{n} + \sigma^2\delta
$$

其中 $s$ 为有效稀疏度，$d$ 为特征维度，$n$ 为独立样本量。

+++

## 直观含义与边界

- **对数维度依赖** 样本量仅随维度 $d$ 对数增长，适合高维小样本任务。
- **错配误差项** $\sigma^2\delta$ 刻画模型近似误差带来的不可约下界。
- **极小极大紧致** 当 $\delta=0$ 时，速率与信息论下界在常数因子内匹配。

---

@layout plain
@label 误差分析
@credit 方向键逐步展开。高亮项对应每一步引入的关键变换。

# 为什么均方误差可拆为方差与偏差平方？

```derive
steps:
  - tex: 'e_i = y_i - \hat y_i,\quad <<\bar e>> = \frac{1}{n}\sum_i e_i'
    note: 定义单样本误差及其均值
  - tex: '\mathrm{MSE} = \frac{1}{n}\sum_i (<<e_i-\bar e>>+\bar e)^2'
    note: 在误差项内部加减同一均值
  - tex: '\mathrm{MSE} = <<\frac{1}{n}\sum_i(e_i-\bar e)^2>> + \bar e^2'
    note: 交叉项求和恒为零，完成正交分解
```

---

@layout plain
@label 实验结果
@takeaway 方法 B 在保持较低不确定性的同时取得最高主指标。

# 主要实验结果对比

| 条件 | 样本量 | 主要指标 (%) | 95% 置信区间 |
| :--- | ---: | ---: | ---: |
| 对照基线 | 1,200 | 76.4 | [74.9, 77.9] |
| 方法 A | 1,200 | 82.1 | [80.8, 83.4] |
| **本文方法 B** | **1,200** | **87.5** | **[86.4, 88.6]** |

---

@layout plain
@label 数据可视化
@credit 教学示例，数值为虚构数据。

# 关键指标横向对比

## 评价条件

在统一测试划分下比较三种方案的平均得分，自动突出最优条目。

+++

```bars
unit: "%"
decimals: 1
best: max
rows:
  - [基线, 62]
  - [方法 A, 76]
  - [本文方法, 83]
```

---

@layout plain
@label 交互演示
@credit 教学算例，系数为假设值。

# 参数变化如何影响排序？

## 两个线性模型

模型 A 为 $10+2x$，模型 B 为 $30+x$。

当 $x=20$ 时两条曲线相交，拖动滑块可现场演示临界切换。

+++

```model
label: 参数 x
min: 0
max: 50
step: 1
value: 10
rows:
  - [模型 A, 10, 2]
  - [模型 B, 30, 1]
```

---

@layout plain
@label 系统流程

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

@layout plain
@label 学习曲线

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

@layout plain
@label 鲁棒性测试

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

@layout plain
@label 效率权衡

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

@layout plain
@label 消融实验

# 哪个模块带来的增益更大？

```ablation
csv: docs/examples/ablation.csv
best:
  准确率 (%): max
  延迟 (ms): min
```
