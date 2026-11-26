# MelonBuild Skill

Turn Figma designs into production-ready code in any AI coding agent: structured DOM, real flex layouts, components and state merging, following your project's own conventions.

Website: [melonbuild.com](https://www.melonbuild.com) · [中文说明](#中文)

## Install

Requires Node.js **22.15 or later**.

```sh
npm init @melonbuild
```

The installer:

1. Detects the AI coding agents on your computer.
2. Installs the Skill into the shared `~/.agents/skills/melonbuild` folder, and into each detected agent's own skills folder when it doesn't read the shared one.
3. Signs you in to MelonBuild with your Figma account.

Run the same command again to update. Options (pass them after `--`, e.g. `npm init @melonbuild -- --project`):

| Option | What it does |
| --- | --- |
| `--project` | Install into the current project instead of your user folders |
| `--agents claude-code,cursor` | Install only for these agents, detected or not |
| `--all` | Install for every supported agent |
| `--dir <path>` | Install into a specific skills folder |
| `--list` | List supported agents and what was detected |
| `--no-login` | Skip signing in |
| `-y`, `--yes` | Don't ask for confirmation |
| `--uninstall` | Remove the MelonBuild Skill from every location |

You can also install straight from GitHub with any Agent Skills installer that reads `SKILL.md` from a repository.

## Supported agents

Claude Code, OpenAI Codex, Cursor, GitHub Copilot, Windsurf, Gemini CLI, Google Antigravity, OpenCode, Cline, Kilo Code, Augment, Amp, Factory Droid, Goose, JetBrains Junie, Zed, Warp, Kiro, Continue, Crush, Trae, Qoder, Trae CN, Lingma 通义灵码, CodeBuddy, Qwen Code, Kimi Code, Comate 文心快码, ZCode, JoyCode, MiniMax Code, CodeArts Agent and more.

Any other agent that supports Agent Skills and can run shell commands works too: copy `SKILL.md`, `references/` and `scripts/` into a `melonbuild` folder inside its skills directory.

To add an agent to the installer, add one entry to [`src/agents.mjs`](src/agents.mjs). Research notes and sources are in [`docs/agents-research.md`](docs/agents-research.md).

## Use

Share a Figma link with your agent and describe what you need:

```text
Use melonbuild to build this signup page: https://www.figma.com/design/FILEKEY/xxx?node-id=12-34
```

Your agent fetches the structured design once through [`@melonbuild/cli`](https://www.npmjs.com/package/@melonbuild/cli), plans components and states, downloads only the images it needs and writes the code in your project's framework. Empty projects default to Vite + React + TypeScript + CSS Modules.

## Contents

- `SKILL.md` — how the agent works and the rules it must follow
- `references/` — AST structure and how style fields map to CSS
- `scripts/mb.mjs` — zero-dependency tool for querying the AST in small slices
- `bin/create.mjs`, `src/` — the installer

## 中文

在任何 AI 编程工具里，把 Figma 设计稿做成可上线的代码。安装：

```sh
npm init @melonbuild
```

安装程序会识别你电脑上的 AI 编程工具，把 Skill 装进每一个，并用 Figma 账号登录 MelonBuild。再次运行即可更新。选项需写在 `--` 之后，例如 `npm init @melonbuild -- --project`。完整使用指南见 [melonbuild.com/zh/docs](https://www.melonbuild.com/zh/docs)。

## License

MIT
