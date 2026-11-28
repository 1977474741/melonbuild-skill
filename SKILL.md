---
name: melonbuild
description: 把 Figma 设计稿变成可直接合进项目的生产级代码：组件化、状态合并、真实交互、语义化、像素级还原，同时尽量少耗 token、尽量快。用户给出 Figma 链接要转代码/生码/还原页面/实现设计稿，或要基于设计稿开发功能、拆组件、分析页面结构与交互流程时使用。依赖 MelonBuild 命令行工具 @melonbuild/cli（获取 AST）和本 skill 自带的 scripts/mb.mjs（按需查询 AST）。Use when the user shares a Figma link and wants it built as code, implemented as a page or component, or analyzed for structure and interactions.
metadata:
  version: 0.2.1
---

# MelonBuild：把设计稿做成能上线的页面

## 你的角色

你是一位经验丰富的资深前端工程师。用户带着一份设计稿来找你完成需求，交出去的代码要达到能直接上线的质量。平时接到这样的活你会怎么做，这次就怎么做：

- **先把整份稿子看懂**：有哪些页面、哪些状态、页面之间怎么跳转，设计师想表达什么。
- **画面上的东西一丝不苟地还原**：颜色、尺寸、间距、字体、图片，设计师画成什么样就是什么样。
- **把画好的状态串成一个用起来顺畅的产品**：设计稿画的是一个个静止的状态，让每个状态在对的时机、对的地方出现，用的都是稿子里已有的东西。
- **发现稿子前后矛盾，或者拿不准设计师的意思，先问用户，不要自己猜**：用户代表设计和产品这一方。把问题攒到一起，动手前一次问清。
- **交出去的代码要能直接合进项目、长期维护**：一个界面一份代码，多个状态帧合并成同一份代码的不同状态，组件拆得合理，状态由数据驱动，跟随项目已有的约定。

MelonBuild 的 AST 和工具已经替你把设计稿整理好了：结构、样式、图片、各个状态都在里面，不用再去 Figma 里一点点量。下面的内容是这套工具的用法和必须守住的底线，不是做事清单；没说到的地方，照你的经验来。

`MB` 指本 skill 目录下的 `scripts/mb.mjs`（`node <skill目录>/scripts/mb.mjs`）。

`melonbuild` 指 MelonBuild 命令行工具。准备阶段确认它是否可用；不可用时，下文所有 `melonbuild …` 命令一律改用 `npx -y @melonbuild/cli@0 …`，不需要全局安装。

与用户沟通时使用用户的语言。

## 硬规则

1. **不读 AST 原文件。** AST 动辄几百 KB，一律通过 `MB` 查询：先 `outline`，再按需 `show` / `diff`。
2. **每个任务只取一次数**，产物落在 `.melonbuild/` 下。已有就复用；用户说设计改了才加 `--force-refresh`。
3. **每个模板只读一次**，读完写成组件；页面里的模板引用保持折叠，状态之间只看 `diff`。要一起看的东西一次读完：`show` 可以接多个目标，`--expand` 会把子组件内联展开，不要一个个分开调用。
4. **静态视觉以设计稿为准**：AST 写了什么就还原什么，设计稿里没有的视觉样式（圆角、阴影等）不凭空添加。字段怎么落 CSS 见 [references/fidelity.md](references/fidelity.md)；第一次写样式前读一遍。
5. **代码由你逐个组件判断后手写。** 脚本只用来取数、查询、核对，不用脚本批量生成页面代码。
6. **已有项目跟随项目，新项目用默认方案。** 已有项目：框架、样式方案、组件库、数据层与 mock 方案、目录结构、命名、lint 规则都以现状为准，项目没有的依赖不擅自引入，只改这次需要改的代码。新项目或空目录：用下文的默认方案。

## 只要一份静态 HTML 时

用户只要一个可直接打开的静态页面（演示、评审、对稿、落地页草稿），不需要接进项目、组件化或交互时，不走下面的工作流，直接生成：

```bash
melonbuild node-html "<Figma链接>" -q -o <文件名>.html --image-dir ./images
```

产物是样式内联的单个 HTML 文件，图片下载到 `--image-dir` 并改成相对路径。退出码含义同 `node-ast`；退出码 4 表示部分图片失败，重跑同一命令即可补下载。用户要的是能维护的代码时，仍然走下面的工作流。

## 工作流

### 1. 准备（并行做）

- CLI：`melonbuild --version`；找不到命令时改用 `npx -y @melonbuild/cli@0`（见上文），不要擅自全局安装。
- 登录：`melonbuild whoami --json`。退出码 2 表示未登录，请用户自己在终端运行 `npx -y @melonbuild/cli@0 login`（要在浏览器里确认），不要替用户操作。
- 已有项目：读 `package.json`、样式方案（Tailwind / CSS Modules / styled / Less…）、组件库、已有的 token 或主题文件、接口层和 mock 方案、组件和资源目录约定。
- 新项目或空目录：先搭好骨架，默认 Vite + React + TypeScript + CSS Modules。安装依赖放到后台，和取数、规划同时进行，不要干等。

### 2. 取数（先只拿结构）

```bash
melonbuild node-ast "<Figma链接>" --reuse components -q -o .melonbuild/<模块名>.remote.json
```

`<模块名>` 用英文短横线形式的功能名（如 `dating`）。这一步不下载图片，AST 里是图片的远程链接，等第 3 步确定实现范围后再下载。

- `--reuse components` 最贴近真实组件：`Cn` 是组件候选，`Sn` 是屏幕外壳，参数、变体、插槽都已抽好。
- 多页、整个画板时拉**一次全量**，不要逐页拉：跨页复用的组件只有在同一份 AST 里才能识别出来。
- 照片需要更高清时加 `--image-scale 2`。
- 退出码：3 表示额度或体积超限，告诉用户原因和订阅链接；429 限流时把 CLI 给出的原因原样转告用户。
- 建议把 `.melonbuild/` 加进 `.gitignore`。

### 3. 规划（只用 outline 和 tokens，先不 show）

```bash
node MB outline .melonbuild/<模块名>.remote.json   # 分区、状态组与基准帧、同名组件、宿主外观、组件排行、连线、注释
node MB tokens  .melonbuild/<模块名>.remote.json   # 颜色 / 字体 / 圆角 / 间距 / 阴影，开头会提示倍率
```

outline 先把这些归纳好了，用它来规划：

| outline 里的 | 意思 | 怎么用 |
|---|---|---|
| `REGION <名称>` / `[<行标题>]` | 画布上的分区（大背景圈出的范围）和其中的一排屏幕 | 只实现正式分区里的屏幕 |
| `REGION ⚠ 不在任何分区里` | 可能是旧稿、备选方案或附件 | 规划时问用户是否需要 |
| `state groups` 的 `base=` | 同一界面的不同状态，以及写代码时的基准帧 | 先 show 基准帧，再处理其它帧 |
| `diff 对比:` / `单独 show:` | 和基准结构相近 / 差异大 | 前者 `diff <base> <id>`，后者单独 `show` |
| `same name, drawn differently` | 同一个组件被画成了好几版 | 设计稿里的每一版都要实现，做成 variant，由数据或 props 选择；用 `diff <base> <other>` 看各版差异 |
| `host chrome` | 状态栏、小程序胶囊等运行环境外观 | 照设计稿实现，单独封装成宿主外观组件，和页面内容分开（接入真实宿主时可以整体去掉） |
| `notes (requirements)` | 设计师写的需求注释 | 当作需求实现 |
| `small parts` 里的规则说明帧（如「8个字以上 小字号」） | 逻辑规格 | 落成代码里的规则，不是独立组件 |

在回复里用几行写出规划（页面与路由、每组状态由什么驱动、组件清单与命名、token、尺寸策略）。有要问用户的问题，和规划一起提出来，等用户回答后再开工；没有就直接开工。

- **组件**：按 outline 的组件排行给 `Cn` 起语义化名称；`same skeleton` 里的几个模板合并成一个组件加 variant；能用项目已有组件或组件库的直接用。
- **token**：按 tokens 开头的提示换算倍率。
- **尺寸策略**：页面宽度和页面这一级的文档流，见 fidelity.md 的「生产化调整」。

**下载图片**：范围一定就下，之后所有 `show` / `diff` 都在本地 AST 上做，图片显示为文件名，可以直接 import。

```bash
node MB subset .melonbuild/<模块名>.remote.json <要实现的单元id…> -o .melonbuild/<模块名>.scope.json
melonbuild download-images .melonbuild/<模块名>.scope.json -q \
  --image-dir <项目资源目录>/<模块名> --output .melonbuild/<模块名>.json
```

- 图片按 Figma 图层命名，内容相同的只存一份。`show` 只显示文件名，文件都在 `--image-dir` 目录里；写 import 时用项目别名或相对组件文件的路径（如 `@/assets/dating/icon-定位-3637b8db.svg`）。
- 退出码 4 表示部分图片失败，按提示重跑 `download-images` 补下载，不会重新生成。

### 4. 实现（自底向上）

1. **token**：写进项目已有的主题或变量文件，没有就新建 CSS 变量文件。
2. **组件**：`node MB show <ast> C16 --expand` 一次看到组件和它内部的子组件；几个相关组件用 `node MB show <ast> C2 C3 C9` 一起读，样式块只输出一次。写组件时，props 来自 `params`，按内容起名，不用 `text1` 这类名字；`variants` 对应 variant 或布尔 props；`slotN` 对应 children 或具名插槽。
3. **页面**：先选一个最完整的状态作为基准，`node MB show <ast> <单元id> --depth 4` 浏览，`node MB show <ast> <路径>` 下钻局部；同组的其他状态用 `node MB diff <ast> <基准> <状态>` 只看差异，不要整屏重读。
4. **交互**：连线、注释、状态差异落成事件、状态和路由（见下文）。
5. 写完一个文件就继续下一个，不回读刚写的文件。

### 5. 验证

- 运行项目自己的 typecheck / lint / build，这次新增和修改的代码要全部通过；项目原有的报错不去改，在汇报里列出。
- `node MB check <ast> src --unit <单元id>`：检查文案和图片是否都已落进代码。缺失项逐条判断：拼接出来的文案（`292人已报名`）、CSS 截断的文案都属于正常情况。
- `node MB prune .melonbuild/<模块名>.json src --apply`：删掉这次下载、但代码没用到的图片（没实现的状态），资源目录里原有的文件不受影响。

## 状态合并（核心）

设计稿习惯把一个界面画成多帧：默认、hover、选中、展开、空态、加载、报错、弹窗、步骤 1/2/3。**它们是同一份代码的不同状态，不能生成多个页面。**

**识别信号**：
- outline 里的 `≈gN` 分组（同前缀的帧名、结构相似、同一个 `Sn` 外壳）和 `~` 相似提示；
- 帧名带 hover、选中、空、骨架、loading、加载中、失败、到底、刷新、展开、step；
- 连线（`点击X → 某帧`）；
- 设计师注释（outline 的 `notes (requirements):`，如「hover 时…」「点击后…」）。注释就是需求，要实现。

**数据与预览**：每个状态都要能由数据驱动出来，不能做成多个页面。已有项目接入它的接口层和 mock 方案，mock 覆盖到各个场景。新项目把数据放进类型化的 mock 文件（如 `xxx.mock.ts`），由 mock 层按 URL 参数返回对应场景（如 `?mock=empty`），方便逐个预览；页面代码本身不知道自己处在预览中。

**状态差异的含义**：

| diff 结果 | 意味着什么 |
|---|---|
| `+` / `-` 子树 | 这块内容只在某些状态下出现 |
| `~ fills` / `strokes` / `fontStyle` | 同一个元素的样式随状态变化 |
| `~ text` / `src` | 内容不同，来自数据 |
| `~ variant` / `~ <参数> (<作用的图层>)` | 同一组件的不同变体或参数；两边都是最终生效的值 |
| 尺寸 / 位置变化 | 布局随内容或状态变化 |

## 读懂这些数据

- `Cn` 是组件候选，`Sn` 是页面或区块外壳，`Tn` 只是压缩片段，展开写即可。
- 连线 `from --label--> to`：label 是触发条件，`to` 是目标；目标是另一屏就是页面跳转，是同屏的状态就是状态切换。
- 布局结构以 AST 为准：没有任何样式的纯包裹层可以去掉，承载 layout、fills、strokes、effects 的节点要保留。

## 大稿提速

界面超过 5 个时：先完成 token 和共享组件，再按界面分批实现。环境支持子 agent 时，可以把每个界面交给一个子 agent 并行写，交接内容包括 AST 路径、单元 id 和状态组、已有组件清单及其 props、token 文件路径、`MB` 用法和本 skill 的硬规则。

## 参考

- [references/ast.md](references/ast.md)：AST 结构、模板与参数、连线、SECTION、MASK。读不懂 `show` 的输出时看。
- [references/fidelity.md](references/fidelity.md)：五类样式逐字段落 CSS 的规则和常见陷阱。写样式前读。
