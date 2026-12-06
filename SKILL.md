---
name: melonbuild
description: Figma to code / design-to-code skill — turn Figma designs (single frames or full multi-screen canvases) into high-fidelity, production-quality UI code in your project. Use when the user asks to convert Figma to code, implement or update Figma layers, components, pages, or flows, or analyze a Figma design. 在用户指定的范围内，高还原、按生产级质量把 Figma 设计稿转成生产级代码，适用于 Figma 转代码、实现或修改图层、组件、页面与流程。通过 @melonbuild/cli 获取结构、预览和素材，以 scripts/mb.mjs 按需查询。
metadata:
  version: 0.3.1
---

# MelonBuild：按需实现 Figma 设计

**范围以用户请求为准。** 用户只要求一个组件、局部界面或某项改动时，就在这部分交付。把范围内有依据的内容和状态完整、高还原地做出来，在此基础上尽量快。

**生产级质量适用于这次改动。** 代码要可用、可维护、符合项目约定。未知的业务行为以现有项目或用户说明为依据；缺少会影响交付的关键信息时，指出具体缺口。

MelonBuild 给你两样东西：**设计稿图**（整张画布的总览图和每一帧的图），让你看到设计稿长什么样；**AST**，给你精确的结构、样式和原始素材。

两条硬规则：
1. **AST 只通过 `MB` 查询**，不直接读原文件（动辄几百 KB）。
2. **图片和图标用 AST 给的原文件**，不用图标库或字符替代。

下文的 `MB` 指脚本路径 `<skill目录>/scripts/mb.mjs`。`prepare` 需要 CLI 0.1.5 或更新版本。本机缺少兼容版本时用 `npx -y @melonbuild/cli@^0.1.5 …`。与用户沟通时使用用户的语言。

## 只要一份静态 HTML 时

```bash
melonbuild node-html "<Figma链接>" -q -o <文件名>.html --image-dir ./images
```

## 准备设计资料

```bash
melonbuild prepare "<Figma链接>"
melonbuild prepare "<Figma链接>" --frames 1:608,1:3380 --image-dir <项目资源目录>
```

- 第一条返回总览和帧目录。链接指向单帧时直接准备该帧。任务覆盖整稿时用 `--all`。
- 第二条复用本地 AST 和总览，准备所选帧和素材。输出 JSON 的 `frames[].preview` 是帧图，`imageMap` 是节点到本地素材的索引，`ast` 是查询路径。设计改动后加 `--force-refresh`。
- 如果提示未登录，请用户在终端运行 `melonbuild login`。退出码 3 是额度或体积超限，把原因和订阅链接告诉用户。

`node MB show <ast> <id或组件…> [--depth N] [--expand]` 读结构和样式；`node MB diff <ast> <A> <B>` 看两帧的差异。需要查询范围外的帧时用 `sourceAst`。字段说明见 [AST 结构](references/ast.md) 和 [样式参考](references/fidelity.md)。
