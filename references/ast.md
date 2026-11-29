# AST 结构

`node-ast` 输出紧凑 JSON：`{name, fileKey, connectors?, nodes, templates, globalStyles}`。所有查询都通过 `mb.mjs` 完成，本文只说明它输出的东西是什么意思。

## 节点

`{tag, id?, name?, text?, children?, ...属性}`。`tag` 是 Figma 类型，全大写：

| tag | 含义 / 落点 |
|---|---|
| FRAME / GROUP / INSTANCE / COMPONENT | 容器。没有名字的 FRAME 是纯布局的行或列，照 layout 写成 div |
| SECTION | 画板。大画板的子节点是一个个相互独立的界面；屏幕大小的 SECTION 本身就是一屏，子节点是这一屏的部件（导航栏、列表、tab 栏） |
| TEXT | 文本，内容在 `text` |
| RECTANGLE / ELLIPSE / LINE | 用 CSS 画的形状或装饰层 |
| IMAGE-SVG | 整张导出的图片叶子，用 `<img src>`，保留 AST 中负责布局或裁剪的外层盒子。固定尺寸图片分别使用节点的 `width` 和 `height`。响应式图片的显示尺寸由容器和布局决定，节点宽高可提供基准比例。图片文件的像素尺寸受导出倍率影响，例如设计中的 375×64 可能导出为 750×128。 |
| IMAGE-BG | 旋转、裁切或模糊过的背景图：外层容器 absolute + `pointer-events:none`，内部的 `<img>` 子节点承载 src，其 layout 字段原样照抄 |
| MASK | 少见。裁剪原语（`path` 用于 clip-path），不是图片 |

**节点上的内联属性**（实例级）：`width`、`height`、`borderRadius`、`inset`、`locationRelativeToParent{x,y}`（absolute 定位的 left/top）、`marginLeft` / `marginTop` / `marginRight` / `marginBottom`（流里的位置：不等的间距、偏移，照写成 margin）、`opacity`、`rotate`、`matrix`、`strokeFit`、`scrollTop`/`scrollLeft`、`src`、`canvasXY`（画布坐标，只用于排布画板；节点本身是内容撑开、没有 width/height 时，这里会带上设计稿上的宽高，供判断屏宽参考）。

**`opacity:0` 的节点**是占位盒子（常叫 Spacing），要保留，不要改写成 margin。

**五类样式引用**：`layout`、`fills`、`fontStyle`、`strokes`、`effects` 的值是 `globalStyles` 里的 key。`mb show` 会在输出末尾的 `styles:` 段列出解析好的值（`extends` 已合并）。

同一模板的各个实例可以有不同的图层名（如「已选择」「未选择」），`show --expand` 会显示实例自己的图层名。

## 模板（`--reuse components`）

- 实例：`{t:"C2", id?, args?, children?}`。`children` 只会是插槽 `{tag:"slotN", children}`。
- 模板：`templates.C2 = {body, params?, variants?, uses}`。
  - body 里的 `{"$param":"text1"}` 是占位符，`mb show` 里显示为 `{text1}`。
  - 展开顺序：取 `params` 默认值 → 用 `variants[args.variant]` 覆盖 → 用实例 `args` 覆盖。值为 `null` 表示该属性不存在：比如位置参数为 null，就是这个实例没有绝对定位，按父容器的排布摆放。
  - 参数名按类型编号（`text1`、`src1`、`width1`、`pos1`、`fills1`、`layout1`…），没有业务含义，封装时要按内容重新起名。
  - 多个属性一起变化时会收成一个 variant，通常对应组件状态（选中、禁用、成功、失败）。
  - `slotN` 是插槽位置，实例传入的节点就是该容器的子节点。
- 前缀：`Cn` 是组件候选；`Sn` 超过 50 个节点，是屏幕或区块外壳；`Tn` 少于 3 个节点，是压缩片段。`uses` 是展开后在全稿出现的次数。
- 同一模板的不同实例只在 `args` 上有差异，没有其他覆写通道。
- 节点 `id` 只在根、分组层、单元、连线端点上出现，其他节点用 `mb` 的路径寻址：`<id>/<子序号>/…`。

## 蒙版

被蒙版裁剪的内容是容器的子节点，裁剪写在容器上：`overflow:hidden` + `borderRadius`，或 layout 的 `clipPath`（照写成 `clip-path`），或节点上的 `maskFills`（引用 fill 样式，落成 `mask-image/size/position/repeat`）。

## 连线 `connectors`

`{id, label, from, to, fromRaw?, fromName?, toRaw?, toName?, fromUnresolved?, arrow?}`：设计师画的交互流程线，**不参与渲染和布局**。

- `label` 是触发条件（如「点击提交」）。
- `from` 或 `to` 里带 `/` 时，表示端点在模板实例里，从外到内逐层定位。
- 有 `fromName` 时，说明端点被上溯到了某个祖先节点，要按 `fromName` 判断意图（例如 `fromName="按钮 Button"` 指的是那个按钮，不是整个容器）。

## 画板与注释

- SECTION 里与界面并列的 TEXT 节点通常是设计师注释（`mb outline` 列在 `notes:` 里），描述交互、边界情况和动效，要当作需求实现。
- 只有还原整张画板时才用 `canvasXY` 做 absolute 排布；生成产品代码时，每个界面独立成为页面或组件。

## check

清单列出本次实现的单元和打开它的地址（`outline` 里的单元 id 作键）。`check` 按设计稿宽度（2x / 3x 稿自动换算）打开每个地址，截一张整页图存到清单旁边的 `shots/<id>.png`，有对应帧图时，把设计稿和页面截图拼在 `pairs/<id>.png`。用 `steps` 在截图前等待内容出现、点击或滚动。需要模拟接口结果时，单元的 `stub` 步骤会在打开地址前注册。

```json
{
  "baseURL": "http://localhost:5173",
  "units": {
    "23:14": "/#/cart",
    "35:98": {"url": "/#/cart", "steps": [{"see": "购物车"}, {"click": "优惠券"}]}
  }
}
```

**关键交互和窄屏**也写在同一份清单里，`check` 一起跑：

```json
{
  "baseURL": "http://localhost:5173",
  "units": {"23:14": "/#/cart"},
  "widths": [320, 375, 430],
  "pages": ["/#/profile"],
  "flows": {
    "加购后结算": [
      {"goto": "/#/goods/1"},
      {"click": "加入购物车"},
      {"click": "购物车"},
      {"see": "合计"},
      {"fill": "手机号", "value": "13800138000"},
      {"check": "同意协议"},
      {"click": "提交订单"},
      {"url": "/pay"},
      {"reload": true},
      {"count": ".order-item", "is": 1}
    ]
  }
}
```

| 步骤 | 作用 |
|---|---|
| `goto` | 打开地址（相对 baseURL） |
| `click` | 点击：按钮、链接、标签页、复选框等的可见名称（完全一致），找不到再按文字找；也可以写选择器 `css=…` `text=…` `role=…` |
| `fill` + `value` | 输入：按标签、占位文字或可见名称找输入框 |
| `check` | 勾选复选框 |
| `see` / `notSee` | 等这段文字出现 / 消失 |
| `url` | 等地址包含这段 |
| `count` + `is` | 等看得见的、匹配选择器的元素数量相符 |
| `reload` | 刷新页面（检查数据是否保存） |
| `scroll` | `"bottom"` / `"top"` 滚到边缘，也可以传可见文字或选择器，把元素滚入视口 |
| `drag` + `dx` / `dy` | 从目标元素中心拖动指定像素。`drag: true` 从视口上方开始 |
| `stub` + `status` / `json` / `body` | 在浏览器测试中拦截 URL（如 `"**/api/orders"`），返回指定 HTTP 状态和 JSON 或文本。流程中把它写在发出该请求的步骤前 |
| `wait` | 等待指定毫秒数，最多 5000。等页面文字时用 `see` 或 `notSee` |

所有步骤只操作**看得见的**元素，每步最多等 5 秒；流程中页面脚本报错也算失败。失败时报告是第几步、哪一步、为什么。`widths` 对 `units` 和 `pages` 里的每个地址检查横向溢出，只写需求要支持的屏宽。`--unit` 只查单个单元时，不跑流程和窄屏。

`check` 只报脚本能确定的缺陷：裂图（图片地址明确加载失败）、页面脚本报错、流程某一步走不通、指定屏宽下横向溢出。像不像设计稿不由脚本判断，看截图对照。

Playwright 优先用本机已有的（`playwright` 命令能找到的那份），没有才装进 MelonBuild 的全局缓存目录，不改动项目依赖；浏览器优先用本机的 Chrome / Edge。`--unit <id>` 只查一个单元（不跑流程和窄屏），`--report <文件>` 保存全部结果。
