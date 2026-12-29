import { head } from './render.mjs'
import { read } from './files.mjs'

// Common science concepts come first. The entire icon library can also be searched by name.
const groups = {
  实验与测量:
    'microscope 显微镜,flask-conical 锥形瓶,flask-round 圆底烧瓶,test-tube 试管,pipette 滴管,beaker 烧杯,thermometer 温度计,scale 天平,ruler 尺寸标尺,timer 计时器,scan-line 扫描,activity 信号波形',
  计算与机器人:
    'bot 机器人,brain-circuit 神经网络,cpu 处理器芯片,network 网络拓扑,circuit-board 电路板,radio-tower 通信,radar 雷达,camera 相机视觉,antenna 天线传感器,drone 无人机,orbit 轨道,box 立方体,move-3d 空间坐标',
  数学与统计:
    'sigma 求和,variable 变量,square-function 函数,calculator 计算器,ratio 比例,axis-3d 三维坐标轴,chart-line 折线图,chart-scatter 散点图,chart-column 柱状图,chart-pie 饼图,chart-no-axes-combined 图表趋势,table 表格,braces 集合',
  生命与环境:
    'dna 基因序列,brain 大脑,heart-pulse 心电,stethoscope 听诊器,pill 药物,leaf 植物,sprout 发芽,globe 地球,earth 全球,atom 原子,sun 太阳,wind 风速,droplets 水滴',
  数据与方法:
    'database 数据库,hard-drive 硬盘,files 文件集,folder 文件夹,funnel 筛选过滤,layers 层级,workflow 工作流,git-branch 分支,git-merge 融合,blocks 模块,code 代码,terminal 终端,sliders-horizontal 参数设置',
  论文与报告:
    'book-open 书籍文献,library 图书馆,quote 引用,file-text 论文文档,graduation-cap 学术,lightbulb 创意想法,target 目标,users 团队,search 搜索,presentation 演示报告,pen-line 画笔,pointer 指针,palette 配色',
}
export function iconGuide() {
  const nodes = JSON.parse(read('node_modules/lucide-static/icon-nodes.json'))
  const tags = JSON.parse(read('node_modules/lucide-static/tags.json'))
  const featured = []
  for (const [group, items] of Object.entries(groups)) {
    for (const item of items.split(',')) {
      const [name, zh] = item.split(' ')
      if (!nodes[name]) throw Error('图标不存在 ' + name)
      featured.push({ name, zh, group })
    }
  }
  const data = JSON.stringify({ featured, tags, nodes }).replaceAll('<', '\\u003c')
  return (
    head('科研图标') +
    `
<link rel="stylesheet" href="theme.css">
<link rel="stylesheet" href="guide.css">
</head><body class="guide" data-theme="light"><main class="icons">
<header class="intro"><a href="layouts.html">返回版式库 ↗</a><h1>科研图标</h1>
<p>点击图标复制 Markdown，粘贴到标题或正文中。图标颜色随主题变化。中文搜索覆盖精选图标，英文搜索覆盖整个 Lucide 图标库。</p></header>
<input type="search" autofocus aria-label="搜索图标" placeholder="试试「显微镜」、「机器人」或 chart">
<nav></nav><p role="status"></p><div class="icon-results"></div>
<button id="more">显示更多</button>
<footer>Lucide · <a href="lib/licenses/lucide-static.txt">许可说明</a></footer>
</main>
<script type="application/json" id="catalog">${data}</script>
<script src="icons.js"></script></body></html>`
  )
}
