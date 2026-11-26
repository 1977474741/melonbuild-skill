# Coding agents: Agent Skills (SKILL.md) support, paths, detection

Research date: 2026-11-26. Method: web research (official docs preferred), cross-checked against the
`vercel-labs/skills` CLI agent registry (`src/agents.ts`, main branch, fetched 2026-11-26).

Conventions:
- `~` = user home (`os.homedir()`); on Windows that is `%USERPROFILE%`. Unless noted, every agent uses the
  same home-relative path on Windows (e.g. `%USERPROFILE%\.claude\skills`).
- `$XDG_CONFIG_HOME` defaults to `~/.config`. vercel-labs/skills deliberately uses `xdg-basedir` (=> `~/.config`
  even on Windows) for OpenCode / Amp / Goose because those tools do the same.
- "Shared" = the cross-tool `~/.agents/skills` (global) and `.agents/skills` (project) locations defined by
  the Agent Skills ecosystem.
- All skill dirs expect `<dir>/<skill-name>/SKILL.md`; most agents require the folder name == frontmatter `name`
  (Zed, Augment, Crush, Kilo say so explicitly) -> keep folder `melonbuild/` and `name: melonbuild`.

## Key takeaways

1. **SKILL.md is now near-universal.** Every mainstream agent researched supports it natively except
   **Aider** (no native loader; `--read` fallback) and **CodeGeeX** (no evidence found). Amazon Q Developer CLI
   is superseded by **Kiro CLI** (which supports skills).
2. **`~/.agents/skills` is the highest-leverage global target.** Read natively (per official docs) by: Codex,
   GitHub Copilot (CLI / VS Code / cloud), Gemini CLI, OpenCode, Amp, Factory Droid, Goose, Crush, Zed, Warp,
   Kimi Code CLI, Qwen Code, Kilo Code, Augment, Cursor (3rd-party sources). NOT read globally by: Claude
   Code, Antigravity (explicitly), Windsurf (unconfirmed), Cline, Kiro, Trae/Trae CN, Qoder, Lingma, CodeBuddy,
   Comate (project-level `.agents/skills` only), ZCode, Junie (unconfirmed), JoyCode (unconfirmed).
3. **Recommended install strategy:** write one canonical copy to `~/.agents/skills/melonbuild/`, then copy
   (or symlink, with copy fallback on Windows) into each detected agent's own global dir when that agent does
   not read `~/.agents/skills`. Avoid writing the same skill name into two dirs an agent reads (duplicates /
   precedence warnings) — e.g. for Codex/Zed/Warp/Goose, `~/.agents/skills` alone suffices.
   `~/.claude/skills` is a secondary compatibility path read by OpenCode, Amp, Crush, Warp, Copilot (VS/SSMS),
   Augment, Kilo, Goose, Cursor (3rd-party), so do not also write there unless Claude Code is detected.
4. **Dead / sunset products (still detect for cleanup, de-prioritise):** Roo Code (shut down 2026-05-15,
   repo archived, extension frozen at v3.54.0), iFlow CLI (service closed 2026-04-17, users told to move to
   Qoder), Continue (3rd-party reports it is unmaintained / read-only since mid-2026 — unverified), Amazon Q
   Developer CLI (replaced by Kiro CLI Nov 2025; `q` entry points still work, config moved to `~/.kiro`),
   Gemini CLI (for free / AI Pro users served by Antigravity CLI since 2026-06 per 3rd-party; Gemini CLI itself
   still exists).
5. **All listed agents can run shell commands** (agent modes with terminal tool, usually behind approval),
   except Aider in its normal flow (it has `/run` but is not an autonomous tool loop) and CodeGeeX
   (unclear). Zed/Cline/Kiro etc. gate shell behind user approval — SKILL.md should tell the agent to run
   `npx -y @melonbuild/cli ...` and expect a permission prompt.

## (a) Summary table

| Agent | Region | Skills | Global skill dir (posix; win = same under %USERPROFILE% unless noted) | Project skill dir | Reads ~/.agents/skills? | Detect | Conf. |
|---|---|---|---|---|---|---|---|
| Claude Code | intl | yes | `~/.claude/skills` (`$CLAUDE_CONFIG_DIR/skills`) | `.claude/skills` | no | `~/.claude`, bin `claude` | high |
| OpenAI Codex (CLI/IDE/app) | intl | yes | `~/.agents/skills` (legacy `~/.codex/skills` still read) | `.agents/skills` | yes (primary) | `~/.codex` (`$CODEX_HOME`), bin `codex`, Codex.app | high |
| Cursor (IDE + cursor-agent CLI) | intl | yes | `~/.cursor/skills` | `.cursor/skills` (+ `.agents/skills`) | yes (3rd-party) | `~/.cursor`, Cursor.app, bins `cursor`,`cursor-agent` | high (own dir) / med (.agents) |
| Windsurf (Cascade) | intl | yes | `~/.codeium/windsurf/skills` (also `~/.config/devin/skills`) | `.windsurf/skills` (new: `.devin/skills`; also `.agents/skills`) | unconfirmed | `~/.codeium/windsurf`, Windsurf.app, bin `windsurf` | high |
| GitHub Copilot (VS Code agent, CLI, cloud) | intl | yes | `~/.copilot/skills` | `.github/skills` (also `.claude/skills`, `.agents/skills`) | yes | `~/.copilot`, bin `copilot`, VS Code ext `github.copilot-chat` | high |
| Gemini CLI | intl | yes | `~/.gemini/skills` | `.gemini/skills` (also `.agents/skills`) | yes | `~/.gemini`, bin `gemini` | high |
| Google Antigravity (IDE / App 2.0 / `agy` CLI) | intl | yes | `~/.gemini/config/skills` (legacy IDE: `~/.gemini/antigravity/skills`) | `.agents/skills` (legacy `.agent/skills`) | **no** (explicit) | `~/.gemini/antigravity`, `~/.gemini/antigravity-cli`, Antigravity.app, bin `agy` | high |
| OpenCode | intl | yes | `~/.config/opencode/skills` | `.opencode/skills` (also `.claude/skills`, `.agents/skills`) | yes | `~/.config/opencode`, bin `opencode` | high |
| Cline | intl | yes (toggle "Enable Skills" in older builds) | `~/.cline/skills` | `.cline/skills` (also `.clinerules/skills`, `.claude/skills`) | not in docs | `~/.cline`, VS Code ext `saoudrizwan.claude-dev`, bin `cline` | med-high |
| Roo Code (DEAD 2026-05-15) | intl | yes | `~/.roo/skills` | `.roo/skills` | unknown | `~/.roo`, ext `rooveterinaryinc.roo-cline` | med |
| Kilo Code | intl | yes | `~/.kilo/skills` (legacy `~/.kilocode/skills`) | `.kilo/skills` (also `.agents/skills`, `.claude/skills`) | yes | `~/.kilo`/`~/.kilocode`, ext `kilocode.kilo-code`, bin `kilo` | high |
| Augment (Auggie CLI + IDE) | intl | yes | `~/.augment/skills` | `.augment/skills` (also `.claude/`, `.agents/skills`) | yes | `~/.augment`, bin `auggie` | high |
| Amp | intl | yes | `~/.config/agents/skills` (also `~/.agents/skills`, `~/.config/amp/skills`) | `.agents/skills` | yes | `~/.config/amp`, bin `amp` | high |
| Factory Droid | intl | yes | `~/.factory/skills` (also `~/.agents/skills`) | `.factory/skills` (also `.agents/skills`) | yes | `~/.factory`, bin `droid` | high |
| Goose | intl | yes | `~/.agents/skills` (legacy `~/.config/goose/skills`) | `.agents/skills` (legacy `.goose/skills`) | yes (primary) | `~/.config/goose`, bin `goose` | high |
| JetBrains Junie (IDE plugin + CLI) | intl | yes | `~/.junie/skills` | `.junie/skills` | unconfirmed | `~/.junie`, bin `junie` | high |
| Zed | intl | yes | `~/.agents/skills` | `.agents/skills` | yes (only path) | `~/.config/zed` (Win `%APPDATA%\Zed`), Zed.app, bin `zed` | high |
| Warp | intl | yes | `~/.agents/skills` (also `~/.warp/skills`, `~/.claude/skills`) | `.agents/skills` | yes | `~/.warp`, Warp.app | high |
| Amazon Kiro (IDE + Kiro CLI) | intl | yes | `~/.kiro/skills` (IDE+CLI only) | `.kiro/skills` | not documented | `~/.kiro`, Kiro.app, bins `kiro`,`kiro-cli` | high |
| Amazon Q Developer CLI | intl | no (superseded) | -> use Kiro CLI `~/.kiro/skills` | — | — | `~/.aws/amazonq`, bin `q` | high |
| Aider | intl | **no** | fallback `.aider.conf.yml` `read:` / `aider --read` | — | — | bin `aider`, `~/.aider.conf.yml` | high |
| Continue (likely unmaintained) | intl | yes (cn CLI) | `~/.continue/skills` | `.continue/skills` (also `.claude/skills`) | unknown | `~/.continue`, bin `cn` | med-low |
| Crush (Charm) | intl | yes | `~/.config/crush/skills` (Win `%LOCALAPPDATA%\crush\skills`); also `~/.config/agents/skills`, `~/.agents/skills`, `~/.claude/skills` | `.crush/skills` (also `.agents/`, `.claude/`, `.cursor/skills`) | yes | `~/.config/crush`, bin `crush` | high |
| Trae (international) | intl | yes | `~/.trae/skills` | `.trae/skills` | no | `~/.trae`, Trae.app | high |
| Trae CN (ByteDance) | cn | yes | `~/.trae-cn/skills` | `.trae/skills` | no | `~/.trae-cn`, "Trae CN.app" | med-high |
| Qoder (Alibaba, IDE+CLI+JetBrains) | cn | yes | `~/.qoder/skills` | `.qoder/skills` | no | `~/.qoder`, Qoder.app, bin `qodercli` | high |
| Qoder CN | cn | yes | `~/.qoder-cn/skills` | `.qoder/skills` | no | `~/.qoder-cn` | med-high |
| 通义灵码 Lingma (now "Qoder CN series") | cn | yes | `~/.lingma/skills` | `.lingma/skills` | no | `~/.lingma`, Lingma.app, ext `Alibaba-Cloud.tongyi-lingma` | high |
| CodeBuddy (Tencent, IDE + CodeBuddy Code CLI) | cn | yes | `~/.codebuddy/skills` | `.codebuddy/skills` | no | `~/.codebuddy`, CodeBuddy.app, bins `codebuddy`,`cbc` | high |
| Qwen Code | cn | yes | `~/.qwen/skills` (also `~/.agents/skills`) | `.qwen/skills` (also `.agents/skills`) | yes | `~/.qwen`, bin `qwen` | high |
| iFlow CLI (DEAD 2026-04-17) | cn | yes | `~/.iflow/skills` | `.iflow/skills` | no | `~/.iflow`, bin `iflow` | high |
| Kimi Code CLI (Moonshot) | cn | yes | `~/.kimi-code/skills` (`$KIMI_CODE_HOME/skills`) + `~/.agents/skills` | `.kimi-code/skills`, `.agents/skills` | yes | `~/.kimi-code` (legacy `~/.kimi`), bin `kimi` | high |
| Baidu Comate / Zulu | cn | yes | `~/.comate/skills` (do not touch `.system/`) | `.comate/skills` (also `.agents/skills`) | project only | `~/.comate`, ext `baiducomate.comate` (id unverified) | high |
| 智谱 CodeGeeX | cn | **no evidence** | fallback: none reliable (custom instructions in plugin UI) | — | — | VS Code ext `aminer.codegeex` | low |
| 智谱 ZCode (other notable CN) | cn | yes | `~/.zcode/skills` | not exposed on disk (UI import) | no | `~/.zcode`, ZCode.app | med-high |
| JD JoyCode (other notable CN) | cn | yes | `~/.joycode/skills` | `.joycode/skills` (maybe `.agents/skills`) | unknown | `~/.joycode` | med |
| MiniMax Code (other CN) | cn | yes | `~/.minimax/skills` | `.minimax/skills` | unknown | `~/.minimax`, "MiniMax Code.app" | low-med (vercel registry only) |
| Huawei CodeArts Agent (other CN) | cn | yes | `~/.codeartsdoer/skills` | `.codeartsdoer/skills` | unknown | `~/.codeartsdoer` | low-med (vercel registry only) |

## (b) Proposed JSON registry

Notes on fields:
- Paths use `~` for home; installer expands with `os.homedir()`. `${XDG_CONFIG_HOME:-~/.config}` style tokens
  are written as `$XDG_CONFIG_HOME` and must default to `~/.config`. Env overrides are noted in `notes`
  (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `KIMI_CODE_HOME`, `CRUSH_SKILLS_DIR`).
- `globalSkillDir.win32` null => same as posix with `~` = `%USERPROFILE%`.
- `apps` = macOS app bundle paths; on Windows check `%LOCALAPPDATA%\Programs\<Name>` (unverified per app).
- `bins` are probed on PATH; names marked unverified in `notes` where I could not confirm.
- Extra suggested field `readsSharedAgentsDir` lets the installer skip a per-agent copy when the canonical
  `~/.agents/skills` copy already covers it. `status` flags sunset products.

```json
[
  {
    "id": "claude-code", "displayName": "Claude Code", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.claude/skills", "win32": null },
    "projectSkillDir": ".claude/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.claude"], "bins": ["claude"], "apps": ["/Applications/Claude.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://code.claude.com/docs/en/skills", "confidence": "high",
    "notes": "Honor CLAUDE_CONFIG_DIR. Claude.app presence alone does not imply Claude Code; prefer ~/.claude or bin."
  },
  {
    "id": "codex", "displayName": "OpenAI Codex (CLI / IDE / app)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.agents/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.codex", "/etc/codex"], "bins": ["codex"], "apps": ["/Applications/Codex.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://developers.openai.com/codex/skills", "confidence": "high",
    "notes": "Honor CODEX_HOME for detection. Legacy ~/.codex/skills still read; do not write both (duplicate). Admin scope /etc/codex/skills."
  },
  {
    "id": "cursor", "displayName": "Cursor", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.cursor/skills", "win32": null },
    "projectSkillDir": ".cursor/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.cursor"], "bins": ["cursor", "cursor-agent"], "apps": ["/Applications/Cursor.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://cursor.com/docs/skills", "confidence": "high",
    "notes": "Official doc confirms ~/.cursor/skills (only this dir syncs to Cloud Agents). ~/.agents, ~/.claude, ~/.codex compat reads per 3rd-party sources. Prefer writing ~/.cursor/skills explicitly."
  },
  {
    "id": "windsurf", "displayName": "Windsurf (Cascade)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.codeium/windsurf/skills", "win32": null },
    "projectSkillDir": ".windsurf/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.codeium/windsurf"], "bins": ["windsurf"], "apps": ["/Applications/Windsurf.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://docs.devin.ai/desktop/cascade/skills", "confidence": "high",
    "notes": "Docs moved to docs.devin.ai; new project path .devin/skills, legacy .windsurf/skills still read; .agents/skills project read per MS APM issue. Global alt ~/.config/devin/skills (shared with Devin CLI)."
  },
  {
    "id": "github-copilot", "displayName": "GitHub Copilot (VS Code agent mode, Copilot CLI, cloud agent)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.copilot/skills", "win32": null },
    "projectSkillDir": ".github/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.copilot", "~/.vscode/extensions/github.copilot-chat-*"], "bins": ["copilot"], "apps": ["/Applications/Visual Studio Code.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills", "confidence": "high",
    "notes": "Personal: ~/.copilot/skills or ~/.agents/skills (GitHub docs); VS/SSMS also ~/.claude/skills. Project also .claude/skills, .agents/skills. Ext-glob detection needs readdir match."
  },
  {
    "id": "gemini-cli", "displayName": "Gemini CLI", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.gemini/skills", "win32": null },
    "projectSkillDir": ".gemini/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.gemini"], "bins": ["gemini"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://geminicli.com/docs/cli/skills/", "confidence": "high",
    "notes": "~/.agents/skills alias takes precedence over ~/.gemini/skills within the tier. ~/.gemini also exists for Antigravity users, so ~/.gemini alone is a weak signal; prefer bin."
  },
  {
    "id": "antigravity", "displayName": "Google Antigravity (IDE, App 2.0, agy CLI)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.gemini/config/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.gemini/antigravity", "~/.gemini/antigravity-cli", "~/.gemini/config"], "bins": ["agy", "antigravity"], "apps": ["/Applications/Antigravity.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://antigravity.google/docs/skills/", "confidence": "high",
    "notes": "Does NOT read ~/.agents/skills globally. Legacy IDE global ~/.gemini/antigravity/skills, legacy project .agent/skills. CLI additionally reads ~/.gemini/antigravity-cli/skills and ~/.gemini/skills. Bin names agy/antigravity: agy confirmed by vercel source comment; 'antigravity' unverified."
  },
  {
    "id": "opencode", "displayName": "OpenCode", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "$XDG_CONFIG_HOME/opencode/skills", "win32": "~/.config/opencode/skills" },
    "projectSkillDir": ".opencode/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["$XDG_CONFIG_HOME/opencode"], "bins": ["opencode"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://opencode.ai/docs/skills/", "confidence": "high",
    "notes": "Also reads ~/.claude/skills, ~/.agents/skills, .claude/skills, .agents/skills. Uses ~/.config even on Windows (xdg-basedir)."
  },
  {
    "id": "cline", "displayName": "Cline", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.cline/skills", "win32": null },
    "projectSkillDir": ".cline/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.cline", "~/.vscode/extensions/saoudrizwan.claude-dev-*"], "bins": ["cline"], "apps": [] },
    "fallback": { "kind": "rules", "path": ".clinerules/" }, "canRunShell": true,
    "docsUrl": "https://docs.cline.bot/customization/skills", "confidence": "medium",
    "notes": "Skills were experimental behind Settings > Features > Enable Skills; may need user to toggle. Project also .clinerules/skills, .claude/skills. vercel-labs registry claims .agents/skills + ~/.agents/skills but official docs don't list them — write ~/.cline/skills. Global wins on name clash."
  },
  {
    "id": "roo-code", "displayName": "Roo Code", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.roo/skills", "win32": null },
    "projectSkillDir": ".roo/skills", "readsSharedAgentsDir": false, "status": "discontinued",
    "detect": { "dirs": ["~/.roo", "~/.vscode/extensions/rooveterinaryinc.roo-cline-*"], "bins": [], "apps": [] },
    "fallback": { "kind": "rules", "path": ".roo/rules/" }, "canRunShell": true,
    "docsUrl": "https://www.morphllm.com/roo-code", "confidence": "medium",
    "notes": "Shut down 2026-05-15 (repo archived, ext frozen v3.54.0). Successors: Zoo Code fork, Cline, Kilo. Install only if detected; low priority."
  },
  {
    "id": "kilo-code", "displayName": "Kilo Code", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.kilo/skills", "win32": null },
    "projectSkillDir": ".kilo/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.kilo", "~/.kilocode", "~/.vscode/extensions/kilocode.kilo-code-*"], "bins": ["kilo"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://kilo.ai/docs/customize/skills", "confidence": "high",
    "notes": "Legacy ~/.kilocode/skills. ~/.agents/skills and ~/.claude/skills are 'trusted' global locations; script execution only allowed from trusted (global) locations — global install matters for scripts/mb.mjs."
  },
  {
    "id": "augment", "displayName": "Augment (Auggie CLI / IDE)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.augment/skills", "win32": null },
    "projectSkillDir": ".augment/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.augment"], "bins": ["auggie"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://docs.augmentcode.com/cli/skills", "confidence": "high",
    "notes": "Reads .augment/.claude/.agents skills in workspace and home; ~/.augment/skills highest precedence. CLI reference page omits .agents (doc inconsistency). IDE ext support for skills: docs.augmentcode.com/using-augment/skills."
  },
  {
    "id": "amp", "displayName": "Amp", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "$XDG_CONFIG_HOME/agents/skills", "win32": "~/.config/agents/skills" },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["$XDG_CONFIG_HOME/amp"], "bins": ["amp"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://ampcode.com/docs/customize/skills", "confidence": "high",
    "notes": "Also reads ~/.agents/skills, ~/.config/amp/skills, .claude/skills, ~/.claude/skills. ~/.agents/skills copy is enough unless user set amp.skills.disableGlobalAgentsSkills (then ~/.config/amp/skills)."
  },
  {
    "id": "factory-droid", "displayName": "Factory Droid", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.factory/skills", "win32": null },
    "projectSkillDir": ".factory/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.factory"], "bins": ["droid"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://docs.factory.ai/cli/configuration/skills", "confidence": "high",
    "notes": "Compat: ~/.agents/skills, ~/.agent/skills, .agents/skills, .agent/skills. Restart droid to rescan."
  },
  {
    "id": "goose", "displayName": "Goose", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.agents/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["$XDG_CONFIG_HOME/goose"], "bins": ["goose"], "apps": ["/Applications/Goose.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://goose-docs.ai/docs/guides/context-engineering/using-skills/", "confidence": "high",
    "notes": "Legacy ~/.config/goose/skills, .goose/skills, .claude/skills still read. Project moved to github.com/aaif-goose/goose (Apr 2026). Windows config dir %APPDATA%\\Block\\goose\\config (unverified)."
  },
  {
    "id": "junie", "displayName": "JetBrains Junie (IDE plugin + CLI)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.junie/skills", "win32": null },
    "projectSkillDir": ".junie/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.junie"], "bins": ["junie"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://junie.jetbrains.com/docs/agent-skills.html", "confidence": "high",
    "notes": "~/.agents/skills support claimed only by 3rd-party (Skillry) — write ~/.junie/skills. IDE plugin needs >= 2xx.620.xx. JetBrains IDE install alone != Junie; ~/.junie may only appear after first run."
  },
  {
    "id": "zed", "displayName": "Zed (native agent)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.agents/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["$XDG_CONFIG_HOME/zed", "%APPDATA%/Zed"], "bins": ["zed"], "apps": ["/Applications/Zed.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://zed.dev/docs/ai/skills", "confidence": "high",
    "notes": "Only ~/.agents/skills and <worktree>/.agents/skills; no custom paths. Folder name must equal name. Agent can't edit skill files without approval. Zed macOS config also ~/.config/zed."
  },
  {
    "id": "warp", "displayName": "Warp", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.agents/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.warp"], "bins": ["warp", "oz"], "apps": ["/Applications/Warp.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://docs.warp.dev/agents/capabilities/skills/", "confidence": "high",
    "notes": "Also ~/.warp/skills, ~/.claude/skills and many other agents' dirs (.codex, .cursor, .gemini, .copilot, .factory, .github, .opencode). Bin names unverified."
  },
  {
    "id": "kiro", "displayName": "Amazon Kiro (IDE + Kiro CLI)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.kiro/skills", "win32": null },
    "projectSkillDir": ".kiro/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.kiro"], "bins": ["kiro", "kiro-cli"], "apps": ["/Applications/Kiro.app"] },
    "fallback": { "kind": "steering", "path": "~/.kiro/steering/" }, "canRunShell": true,
    "docsUrl": "https://kiro.dev/docs/skills/", "confidence": "high",
    "notes": "Global skills only on IDE + CLI (not Web/Mobile). Custom agents need resources entry skill://~/.kiro/skills/*/SKILL.md. Shell tool gated by allow/deny list."
  },
  {
    "id": "amazon-q-cli", "displayName": "Amazon Q Developer CLI (legacy)", "region": "intl", "supportsSkills": "no",
    "globalSkillDir": { "posix": null, "win32": null },
    "projectSkillDir": null, "readsSharedAgentsDir": false, "status": "superseded",
    "detect": { "dirs": ["~/.aws/amazonq"], "bins": ["q"], "apps": [] },
    "fallback": { "kind": "migrate-to", "path": "kiro" }, "canRunShell": true,
    "docsUrl": "https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/upgrade-to-kiro.html", "confidence": "high",
    "notes": "Replaced by Kiro CLI (v1.20, 2025-11-17); auto-update moved config to ~/.kiro. If only ~/.aws/amazonq exists, fallback rules dir .amazonq/rules/ (project) — or tell user to upgrade."
  },
  {
    "id": "aider", "displayName": "Aider", "region": "intl", "supportsSkills": "no",
    "globalSkillDir": { "posix": null, "win32": null },
    "projectSkillDir": null, "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": [], "bins": ["aider"], "apps": [] },
    "fallback": { "kind": "read-only-context", "path": "~/.aider.conf.yml (read: [<skillDir>/SKILL.md])" }, "canRunShell": "partial",
    "docsUrl": "https://aider.chat/docs/config/aider_conf.html", "confidence": "high",
    "notes": "No skill loader. Option: append read: entry to ~/.aider.conf.yml (always-in-context) or print instructions. Aider has /run but no autonomous tool loop. AiderDesk (separate app) supports ~/.aider-desk/skills."
  },
  {
    "id": "continue", "displayName": "Continue (cn CLI / IDE ext)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.continue/skills", "win32": null },
    "projectSkillDir": ".continue/skills", "readsSharedAgentsDir": false, "status": "possibly-unmaintained",
    "detect": { "dirs": ["~/.continue"], "bins": ["cn"], "apps": [] },
    "fallback": { "kind": "rules", "path": ".continue/rules/" }, "canRunShell": true,
    "docsUrl": "https://github.com/continuedev/continue/issues/11758", "confidence": "low",
    "notes": "No official skills doc page; paths from GitHub issue (#9696 PR) + vercel registry. Honor CONTINUE_HOME. 3rd-party says project read-only since mid-2026 / acquired — verify."
  },
  {
    "id": "crush", "displayName": "Crush (Charm)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "$XDG_CONFIG_HOME/crush/skills", "win32": "%LOCALAPPDATA%/crush/skills" },
    "projectSkillDir": ".crush/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["$XDG_CONFIG_HOME/crush", "%LOCALAPPDATA%/crush"], "bins": ["crush"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://github.com/charmbracelet/crush", "confidence": "high",
    "notes": "Honor CRUSH_SKILLS_DIR. Also ~/.config/agents/skills, ~/.agents/skills, ~/.claude/skills; project .agents/.claude/.cursor skills. Issue #3366: on Windows only ~/.agents and ~/.claude reliably scanned -> ~/.agents/skills is safest."
  },
  {
    "id": "trae", "displayName": "Trae (international)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.trae/skills", "win32": null },
    "projectSkillDir": ".trae/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.trae"], "bins": ["trae"], "apps": ["/Applications/Trae.app"] },
    "fallback": { "kind": "rules", "path": ".trae/rules/" }, "canRunShell": true,
    "docsUrl": "https://docs.trae.ai/ide/skills", "confidence": "high",
    "notes": "May need 'refresh skills' in settings or restart. SOLO mode also uses skills."
  },
  {
    "id": "trae-cn", "displayName": "Trae CN (ByteDance)", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.trae-cn/skills", "win32": null },
    "projectSkillDir": ".trae/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.trae-cn"], "bins": ["trae-cn"], "apps": ["/Applications/Trae CN.app"] },
    "fallback": { "kind": "rules", "path": ".trae/rules/" }, "canRunShell": true,
    "docsUrl": "https://docs.trae.cn/ide_skills", "confidence": "medium",
    "notes": "Global ~/.trae-cn/skills comes from the vercel registry (the CN build uses a ~/.trae-cn data dir); search snippets of docs.trae.cn did not show the global path explicitly. Write to ~/.trae-cn/skills and verify on a real install. App/bin names unverified."
  },
  {
    "id": "qoder", "displayName": "Qoder (Alibaba; IDE, CLI, JetBrains)", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.qoder/skills", "win32": null },
    "projectSkillDir": ".qoder/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.qoder"], "bins": ["qodercli", "qoder"], "apps": ["/Applications/Qoder.app"] },
    "fallback": { "kind": "rules", "path": ".qoder/rules/" }, "canRunShell": true,
    "docsUrl": "https://docs.qoder.com/extensions/skills", "confidence": "high",
    "notes": "Same skills for IDE and CLI. Docs disagree on user vs project precedence. QoderWork (desktop) uses ~/.qoderwork/skills. iFlow CLI users were migrated here."
  },
  {
    "id": "qoder-cn", "displayName": "Qoder CN", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.qoder-cn/skills", "win32": null },
    "projectSkillDir": ".qoder/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.qoder-cn"], "bins": [], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://help.aliyun.com/en/lingma/qodercli-cn/user-guide/skills", "confidence": "medium",
    "notes": "Aliyun 'Qoder CN series (Lingma)' umbrella; global ~/.qoder-cn/skills per search summary + vercel registry."
  },
  {
    "id": "lingma", "displayName": "通义灵码 Lingma", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.lingma/skills", "win32": null },
    "projectSkillDir": ".lingma/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.lingma"], "bins": [], "apps": ["/Applications/Lingma.app"] },
    "fallback": { "kind": "rules", "path": ".lingma/rules/" }, "canRunShell": true,
    "docsUrl": "https://help.aliyun.com/zh/lingma/user-guide/skills", "confidence": "high",
    "notes": "Restart IDE after install. Covers IDE plugins (VS Code/JetBrains) and Lingma IDE. Rebranded under Qoder CN series. App bundle name unverified."
  },
  {
    "id": "codebuddy", "displayName": "CodeBuddy (Tencent; IDE + CodeBuddy Code CLI)", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.codebuddy/skills", "win32": null },
    "projectSkillDir": ".codebuddy/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.codebuddy"], "bins": ["codebuddy", "cbc"], "apps": ["/Applications/CodeBuddy.app", "/Applications/CodeBuddy CN.app"] },
    "fallback": { "kind": "rules", "path": ".codebuddy/rules/" }, "canRunShell": true,
    "docsUrl": "https://www.codebuddy.ai/docs/cli/skills", "confidence": "high",
    "notes": "Same dirs for intl (codebuddy.ai) and CN (codebuddy.cn). Project wins over user. ${CODEBUDDY_SKILL_DIR} var available in SKILL.md. Name collision: unrelated VS Code ext 'olasunkanmi-SE/codebuddy' also uses ~/.codebuddy/skills. App names/bins partially unverified."
  },
  {
    "id": "qwen-code", "displayName": "Qwen Code", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.qwen/skills", "win32": null },
    "projectSkillDir": ".qwen/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.qwen"], "bins": ["qwen"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://qwenlm.github.io/qwen-code-docs/en/users/features/skills/", "confidence": "high",
    "notes": "Also ~/.agents/skills and .agents/skills; skills.directories setting for extra dirs. Watches dirs live."
  },
  {
    "id": "iflow-cli", "displayName": "iFlow CLI", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.iflow/skills", "win32": null },
    "projectSkillDir": ".iflow/skills", "readsSharedAgentsDir": false, "status": "discontinued",
    "detect": { "dirs": ["~/.iflow"], "bins": ["iflow"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://platform.iflow.cn/en/cli/examples/skill", "confidence": "high",
    "notes": "Service closed 2026-04-17 (still runnable with custom API). Low priority; install only if detected."
  },
  {
    "id": "kimi-code", "displayName": "Kimi Code CLI (Moonshot)", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.kimi-code/skills", "win32": null },
    "projectSkillDir": ".kimi-code/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": ["~/.kimi-code", "~/.kimi"], "bins": ["kimi"], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html", "confidence": "high",
    "notes": "Honor KIMI_CODE_HOME. Also ~/.agents/skills + .agents/skills (so canonical copy suffices). Older kimi-cli used ~/.kimi/skills and ~/.config/agents/skills. Priority Project > User."
  },
  {
    "id": "comate", "displayName": "Baidu Comate / Zulu (文心快码)", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.comate/skills", "win32": null },
    "projectSkillDir": ".comate/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.comate"], "bins": [], "apps": [] },
    "fallback": { "kind": "rules", "path": ".comate/rules/" }, "canRunShell": true,
    "docsUrl": "https://cloud.baidu.com/doc/COMATE/s/Nmma28iqe", "confidence": "high",
    "notes": "Project also .agents/skills; global only ~/.comate/skills. Never write ~/.comate/skills/.system/. VS Code/JetBrains plugin + Comate AI IDE; ext id / app name unverified. Fallback rules path unverified."
  },
  {
    "id": "codegeex", "displayName": "智谱 CodeGeeX", "region": "cn", "supportsSkills": "unknown",
    "globalSkillDir": { "posix": null, "win32": null },
    "projectSkillDir": null, "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": [], "bins": [], "apps": [], "vscodeExtensions": ["aminer.codegeex"] },
    "fallback": { "kind": "manual", "path": null }, "canRunShell": "unknown",
    "docsUrl": "https://codegeex.cn/", "confidence": "low",
    "notes": "No evidence of SKILL.md support found. Zhipu's agentic product is ZCode (separate entry). Suggest skip + print manual instructions."
  },
  {
    "id": "zcode", "displayName": "智谱 ZCode", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.zcode/skills", "win32": null },
    "projectSkillDir": null, "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.zcode"], "bins": [], "apps": ["/Applications/ZCode.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://zcode.z.ai/en/docs/qa", "confidence": "medium",
    "notes": "Official FAQ documents only user-level ~/.zcode/skills; project skills via UI import (vercel registry uses .zcode/skills, unconfirmed)."
  },
  {
    "id": "joycode", "displayName": "JD JoyCode", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.joycode/skills", "win32": null },
    "projectSkillDir": ".joycode/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.joycode"], "bins": [], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://joycode.jd.com/docs/functions/functions-skills/", "confidence": "medium",
    "notes": "Second doc page shows .agents/skills example — possibly also read. Detection dir assumed."
  },
  {
    "id": "minimax-code", "displayName": "MiniMax Code", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.minimax/skills", "win32": null },
    "projectSkillDir": ".minimax/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.minimax"], "bins": [], "apps": ["/Applications/MiniMax Code.app"] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://github.com/vercel-labs/skills/blob/main/src/agents.ts", "confidence": "low",
    "notes": "Only source is vercel-labs registry; not independently verified."
  },
  {
    "id": "codearts-agent", "displayName": "Huawei CodeArts Agent", "region": "cn", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.codeartsdoer/skills", "win32": null },
    "projectSkillDir": ".codeartsdoer/skills", "readsSharedAgentsDir": false, "status": "active",
    "detect": { "dirs": ["~/.codeartsdoer"], "bins": [], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://github.com/vercel-labs/skills/blob/main/src/agents.ts", "confidence": "low",
    "notes": "Only source is vercel-labs registry; not independently verified."
  },
  {
    "id": "universal", "displayName": "Shared ~/.agents/skills (canonical copy)", "region": "intl", "supportsSkills": "yes",
    "globalSkillDir": { "posix": "~/.agents/skills", "win32": null },
    "projectSkillDir": ".agents/skills", "readsSharedAgentsDir": true, "status": "active",
    "detect": { "dirs": [], "bins": [], "apps": [] },
    "fallback": null, "canRunShell": true,
    "docsUrl": "https://agentskills.io", "confidence": "high",
    "notes": "Always install here first. Note Amp/Crush prefer ~/.config/agents/skills too (vercel 'universal' uses $XDG_CONFIG_HOME/agents/skills); ~/.agents/skills has broader reach."
  }
]
```

Other agents present in vercel-labs registry, not researched (add later if desired): AiderDesk (`~/.aider-desk/skills`),
OpenHands (`~/.openhands/skills`), Devin for Terminal (`~/.config/devin/skills`), Mistral Vibe (`~/.vibe/skills`),
Grok Build (`~/.grok/skills`), Tabnine CLI (`~/.tabnine/agent/skills`), Rovo Dev (`~/.rovodev/skills`), IBM Bob
(`~/.bob/skills`), Zencoder (`~/.zencoder/skills`), OpenClaw (`~/.openclaw/skills`), Hermes Agent
(`~/.hermes/skills`), Pi (`~/.agents/skills`), Neovate (`~/.neovate/skills`, Ant Group, CN), Pochi, Kode, Firebender,
ForgeCode, Cortex Code (`~/.snowflake/cortex/skills`), Reasonix, etc.

## Open questions / gaps

1. **Trae CN global path**: official CN doc text mirrors intl (`~/.trae/skills`); vercel registry uses
   `~/.trae-cn/skills`. Needs a check on a real Trae CN install (does it read both?).
2. **Cursor / Windsurf / Junie / Cline reading `~/.agents/skills`**: only 3rd-party evidence (or vercel registry
   assumption). Install into each tool's own dir to be safe; but then watch for duplicate-skill warnings if they
   also read `~/.agents/skills`.
3. **Duplicates**: agents reading many dirs (OpenCode, Amp, Warp, Crush, Cursor, Copilot) may show `melonbuild`
   twice if we write both `~/.agents/skills` and `~/.claude/skills`. Most dedupe by name with a precedence rule,
   but OpenCode/Copilot behaviour on dupes is undocumented.
4. **Windows specifics** unverified for most agents beyond "same path under %USERPROFILE%" (confirmed for Trae,
   Junie, Cline, Kilo, Lingma, Comate). Crush uses `%LOCALAPPDATA%`; Zed config `%APPDATA%\Zed`.
5. **Detection signals** for VS Code extensions (Cline, Roo, Kilo, Copilot, Lingma, Comate, CodeGeeX) need a
   readdir on `~/.vscode/extensions`, `~/.vscode-insiders/extensions`, `~/.cursor/extensions`,
   `~/.windsurf/extensions` etc. Several binary / app-bundle names are unverified (marked in notes).
6. **Shell permission**: every skill-capable agent can run shell, but many require per-command approval
   (Kiro allow-list, Zed, Cline, Copilot). Kilo only executes scripts from skills in *trusted (global)* locations.
7. **Continue** maintenance status and official skill paths are uncertain; CodeGeeX skills status unknown.
8. **Gemini CLI vs Antigravity CLI**: transition for consumer users (June 2026) — install to both
   `~/.gemini/skills`/`~/.agents/skills` (Gemini CLI) and `~/.gemini/config/skills` (Antigravity) when `~/.gemini` exists.

## (c) Sources (accessed 2026-11-26)

- vercel-labs/skills agent registry: https://github.com/vercel-labs/skills/blob/main/src/agents.ts
- Claude: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview , https://code.claude.com/docs/en/skills
- Codex: https://developers.openai.com/codex/skills (via guides: https://www.cubic.dev/blog/codex-skills , https://knightli.com/en/2026/04/29/difference-between-global-and-project-codex-skills/)
- Cursor: https://cursor.com/docs/skills , https://www.cubic.dev/blog/cursor-skills
- Windsurf: https://docs.devin.ai/desktop/cascade/skills , https://github.com/microsoft/apm/issues/1520
- GitHub Copilot: https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills , https://code.visualstudio.com/docs/agent-customization/agent-skills , https://learn.microsoft.com/en-us/visualstudio/ide/copilot-agent-skills
- Gemini CLI: https://geminicli.com/docs/cli/skills/ , https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills.md
- Antigravity: https://antigravity.google/docs/skills/ , https://codelabs.developers.google.com/getting-started-with-antigravity-skills
- OpenCode: https://opencode.ai/docs/skills/
- Cline: https://docs.cline.bot/customization/skills
- Roo Code shutdown: https://thenewstack.io/roo-code-cloud-ides-ai-coding/ , https://blog.kilo.ai/p/thank-you-roo , https://www.morphllm.com/roo-code
- Kilo Code: https://kilo.ai/docs/customize/skills
- Augment: https://docs.augmentcode.com/cli/skills , https://docs.augmentcode.com/cli/reference
- Amp: https://ampcode.com/docs/customize/skills
- Factory Droid: https://docs.factory.ai/cli/configuration/skills
- Goose: https://goose-docs.ai/docs/guides/context-engineering/using-skills/
- Junie: https://junie.jetbrains.com/docs/agent-skills.html
- Zed: https://zed.dev/docs/ai/skills
- Warp: https://docs.warp.dev/agents/capabilities/skills/ , https://docs.warp.dev/agent-platform/cloud-agents/skills-as-agents/
- Kiro: https://kiro.dev/docs/skills/ ; Q -> Kiro: https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/upgrade-to-kiro.html , https://kirotutorial.com/migrate-from-q-developer/
- Aider: https://www.agensi.io/learn/aider-skills-guide , https://libraries.io/pypi/aider-skills , https://aiderdesk.hotovo.com/docs/agent-mode/skills
- Continue: https://github.com/continuedev/continue/issues/11758 , https://terminalskills.io/skills/continue-dev
- Crush: https://github.com/charmbracelet/crush , https://github.com/charmbracelet/crush/issues/3366
- Trae: https://docs.trae.ai/ide/skills?_lang=zh , https://docs.trae.cn/ide_skills , https://github.com/trae-community/trae-skills
- Qoder: https://docs.qoder.com/cli/Skills , https://docs.qoder.com/extensions/skills , https://help.aliyun.com/en/lingma/qodercli-cn/user-guide/skills
- Lingma: https://help.aliyun.com/zh/lingma/user-guide/skills , https://github.com/vercel-labs/skills/pull/450
- CodeBuddy: https://www.codebuddy.ai/docs/cli/skills , https://www.codebuddy.cn/docs/cli/codebuddy-dir , https://cloud.tencent.com/document/product/1831/137452
- Qwen Code: https://qwenlm.github.io/qwen-code-docs/en/users/features/skills/
- iFlow: https://platform.iflow.cn/en/cli/examples/skill , https://vibex.iflow.cn/t/topic/4819 , https://github.com/iflow-ai/iflow-cli/blob/main/README_CN.md
- Kimi Code: https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html
- Comate: https://cloud.baidu.com/doc/COMATE/s/Nmma28iqe , https://cloud.baidu.com/doc/COMATE/s/vm66asjm4
- CodeGeeX / Zhipu: https://docs.bigmodel.cn/cn/managed-agents/skills (API only; no CodeGeeX skills evidence)
- ZCode: https://zcode.z.ai/en/docs/qa , https://github.com/jnMetaCode/superpowers-zh/issues/120
- JoyCode: https://joycode.jd.com/docs/functions/functions-skills/ , https://joycode.jd.com/docs/scalability/Skills/
