---
title: 学术报告题目
subtitle: 一句话概括你想回答的研究问题
author: 报告人
affiliation: 研究机构
event: Research Seminar
date: 报告日期
lang: zh-CN
languages: [zh-CN, en]
translations:
  en:
    title: Research Seminar
    subtitle: State your research question in one sentence
    author: Presenter
    affiliation: Institution
    date: Presentation date
theme: light
file: talk
durations: [5, 10, 20]
defaultDuration: 20
---
@layout cover
@id start
@time 0:20
@outline

# {{title}}

{{subtitle}}

**{{author}}**　 /　 {{affiliation}}　 /　 {{date}}

>>>
[[这里写开场讲稿。按 S 打开演讲者窗口。讲稿只保留在本地演讲版。 || Write your opening remarks here. Press S to see your private speaker notes.]]

---
@id question
@chapter [[研究问题 || Question]]
@takeaway [[本研究要回答的问题是什么？ || What is the central research question?]]

# [[现有方法在哪些条件下失效？ || When do current methods fail?]]

## [[已知结果 || Prior work]]

[[用一项已有研究或一个实例说明目前能做到什么。 || Use one study or example to show what existing methods can do.]]

+++

## [[本研究的思路 || Our approach]]

[[指出证据缺口，并用一句话说明你打算怎样验证。 || Identify the gap and explain how you will test it.]]

>>>
[[如果要引用论文，在页首添加 @cite 和对应的文献键。文献写在 references.bib 或 references.yml。 || Use @cite with a key from references.bib or references.yml.]]

---
@id method
@min 10
@layout rows
@chapter [[研究方法 || Methods]]
@steps

# [[如何检验研究假设？ || How do we test the hypothesis?]]

1. **[[研究对象 || Sample]]** [[说明数据来源、分析单位与适用范围。 || Describe the population and unit of analysis.]]
2. **[[研究设计 || Study design]]** [[说明关键变量、对照条件和选择依据。 || Explain the controls and variables.]]
3. **[[评价方法 || Evaluation]]** [[说明用什么证据判断假设是否成立。 || Define the criteria for the test.]]

>>>
[[首项默认可见。按方向键逐项显示，删除 @steps 即可一次显示全部。 || Use the arrow keys to reveal the remaining steps.]]

---
@id results
@weight 1.5
@chapter [[主要结果 || Results]]
@takeaway [[[查看补充分析 || See supplementary results]]](#details)

# [[结果支持哪一项判断？ || What do the results tell us?]]

| [[比较对象 || Condition]] | [[主要指标 || Primary metric]] | [[不确定性 || Uncertainty]] |
| :--- | ---: | ---: |
| [[对照条件 || Control]] | … | … |
| [[实验条件 || Treatment]] | … | … |
| [[差异 || Difference]] | … | … |

>>>
[[用自己的表格或图片替换。修改页序时，指向 #details 的链接仍然有效。 || Replace the table with your own data. The link to #details survives reordering.]]

---
@id discussion
@optional
@min 20
@chapter [[结论与讨论 || Discussion]]

# [[这项研究回答了什么问题？ || What did the study establish?]]

## [[主要贡献 || Contribution]]

[[用一句话给出结论，并指出支持它的关键证据。 || State the result and the evidence that supports it.]]

+++

## [[适用边界 || Limitations]]

[[说明结论在什么条件下成立，还有什么值得进一步验证。 || Identify the conditions where the result holds and what remains open.]]

---
@id end
@chapter [[结论与讨论 || Discussion]]
@time 0:25
@layout closing
@label Q & A

# [[结论与讨论 || Discussion]]

[[用一句话概括最重要的发现。 || Summarize the main finding in one sentence.]]

**{{author}}**　 /　 {{affiliation}}

>>>
[[提问时可以按 Q 查找备份页。附录仍会随报告导出。 || Press Q to search for backup slides during questions.]]

---
@appendix
@id details
@tags [[误差 推导 补充实验 || error proof ablation]]
@takeaway [[[返回主要结果 || Back to results]]](#results)　　[[[返回讨论 || Back to discussion]]](#end)

# [[补充分析 || Supplementary results]]

[[在此补充推导、实验条件、误差分析或其他可能被问到的细节。 || Add derivations, experimental conditions or error analysis here.]]
