// Registry of AI coding agents that can load the MelonBuild Skill.
// To support a new agent, add one entry. Research notes and sources: docs/agents-research.md.
//
// Path tokens: "~" = home directory, "$XDG_CONFIG_HOME" (defaults to ~/.config), "%LOCALAPPDATA%".
//   skills    Global (user-level) skills directory.
//   win32     Optional Windows override for `skills` (default: same path under the home directory).
//   project   Project-level skills directory, relative to the project root.
//   shared    true when the agent also reads the shared ~/.agents/skills (or .agents/skills in a project).
//             Such agents get the shared copy only, so the Skill is not listed twice.
//   detect    Installed if any directory exists or any binary is on PATH.
//   env       Environment variable that relocates the agent's config dir; skills live in "<env>/skills".

/** @typedef {{id:string,name:string,region:'intl'|'cn',skills:string,win32?:string,project:string|null,shared:boolean,detect:{dirs?:string[],bins?:string[],apps?:string[]},env?:string}} Agent */

/** The shared location read by many agents. Always installed. */
export const SHARED={id:'shared',name:'Shared (~/.agents/skills)',skills:'~/.agents/skills',project:'.agents/skills'};

/** @type {Agent[]} */
export const AGENTS=[
  {id:'claude-code',name:'Claude Code',region:'intl',skills:'~/.claude/skills',project:'.claude/skills',shared:false,env:'CLAUDE_CONFIG_DIR',detect:{dirs:['~/.claude'],bins:['claude']}},
  {id:'codex',name:'OpenAI Codex',region:'intl',skills:'~/.agents/skills',project:'.agents/skills',shared:true,detect:{dirs:['~/.codex'],bins:['codex'],apps:['/Applications/Codex.app']}},
  {id:'cursor',name:'Cursor',region:'intl',skills:'~/.cursor/skills',project:'.cursor/skills',shared:false,detect:{dirs:['~/.cursor'],bins:['cursor','cursor-agent'],apps:['/Applications/Cursor.app']}},
  {id:'github-copilot',name:'GitHub Copilot',region:'intl',skills:'~/.copilot/skills',project:'.github/skills',shared:true,detect:{dirs:['~/.copilot','~/.vscode/extensions/github.copilot-chat-*'],bins:['copilot']}},
  {id:'windsurf',name:'Windsurf',region:'intl',skills:'~/.codeium/windsurf/skills',project:'.windsurf/skills',shared:false,detect:{dirs:['~/.codeium/windsurf'],bins:['windsurf'],apps:['/Applications/Windsurf.app']}},
  {id:'gemini-cli',name:'Gemini CLI',region:'intl',skills:'~/.gemini/skills',project:'.gemini/skills',shared:true,detect:{dirs:['~/.gemini'],bins:['gemini']}},
  {id:'antigravity',name:'Google Antigravity',region:'intl',skills:'~/.gemini/config/skills',project:'.agents/skills',shared:false,detect:{dirs:['~/.gemini/antigravity','~/.gemini/antigravity-cli','~/.gemini/config'],bins:['agy','antigravity'],apps:['/Applications/Antigravity.app']}},
  {id:'opencode',name:'OpenCode',region:'intl',skills:'$XDG_CONFIG_HOME/opencode/skills',project:'.opencode/skills',shared:true,detect:{dirs:['$XDG_CONFIG_HOME/opencode'],bins:['opencode']}},
  {id:'cline',name:'Cline',region:'intl',skills:'~/.cline/skills',project:'.cline/skills',shared:false,detect:{dirs:['~/.cline','~/.vscode/extensions/saoudrizwan.claude-dev-*'],bins:['cline']}},
  {id:'roo-code',name:'Roo Code',region:'intl',skills:'~/.roo/skills',project:'.roo/skills',shared:false,detect:{dirs:['~/.roo','~/.vscode/extensions/rooveterinaryinc.roo-cline-*']}},
  {id:'kilo-code',name:'Kilo Code',region:'intl',skills:'~/.kilo/skills',project:'.kilo/skills',shared:true,detect:{dirs:['~/.kilo','~/.kilocode','~/.vscode/extensions/kilocode.kilo-code-*'],bins:['kilo']}},
  {id:'augment',name:'Augment',region:'intl',skills:'~/.augment/skills',project:'.augment/skills',shared:true,detect:{dirs:['~/.augment'],bins:['auggie']}},
  {id:'amp',name:'Amp',region:'intl',skills:'$XDG_CONFIG_HOME/agents/skills',project:'.agents/skills',shared:true,detect:{dirs:['$XDG_CONFIG_HOME/amp'],bins:['amp']}},
  {id:'factory-droid',name:'Factory Droid',region:'intl',skills:'~/.factory/skills',project:'.factory/skills',shared:true,detect:{dirs:['~/.factory'],bins:['droid']}},
  {id:'goose',name:'Goose',region:'intl',skills:'~/.agents/skills',project:'.agents/skills',shared:true,detect:{dirs:['$XDG_CONFIG_HOME/goose'],bins:['goose'],apps:['/Applications/Goose.app']}},
  {id:'junie',name:'JetBrains Junie',region:'intl',skills:'~/.junie/skills',project:'.junie/skills',shared:false,detect:{dirs:['~/.junie'],bins:['junie']}},
  {id:'zed',name:'Zed',region:'intl',skills:'~/.agents/skills',project:'.agents/skills',shared:true,detect:{dirs:['$XDG_CONFIG_HOME/zed'],bins:['zed'],apps:['/Applications/Zed.app']}},
  {id:'warp',name:'Warp',region:'intl',skills:'~/.agents/skills',project:'.agents/skills',shared:true,detect:{dirs:['~/.warp'],bins:['warp','oz'],apps:['/Applications/Warp.app']}},
  {id:'kiro',name:'Kiro',region:'intl',skills:'~/.kiro/skills',project:'.kiro/skills',shared:false,detect:{dirs:['~/.kiro'],bins:['kiro','kiro-cli'],apps:['/Applications/Kiro.app']}},
  {id:'continue',name:'Continue',region:'intl',skills:'~/.continue/skills',project:'.continue/skills',shared:false,detect:{dirs:['~/.continue'],bins:['cn']}},
  {id:'crush',name:'Crush',region:'intl',skills:'$XDG_CONFIG_HOME/crush/skills',win32:'%LOCALAPPDATA%/crush/skills',project:'.crush/skills',shared:true,detect:{dirs:['$XDG_CONFIG_HOME/crush'],bins:['crush']}},
  {id:'trae',name:'Trae',region:'intl',skills:'~/.trae/skills',project:'.trae/skills',shared:false,detect:{dirs:['~/.trae'],bins:['trae'],apps:['/Applications/Trae.app']}},
  {id:'deepseek',name:'DeepSeek (DSH)',region:'cn',skills:'~/.dsh/skills',project:'.dsh/skills',shared:true,env:'DSH_HOME',detect:{dirs:['~/.dsh'],bins:['dsh'],apps:['/Applications/DeepSeek.app']}},
  {id:'qoder',name:'Qoder',region:'cn',skills:'~/.qoder/skills',project:'.qoder/skills',shared:false,detect:{dirs:['~/.qoder'],bins:['qodercli','qoder'],apps:['/Applications/Qoder.app']}},
  {id:'qoder-cn',name:'Qoder CN',region:'cn',skills:'~/.qoder-cn/skills',project:'.qoder/skills',shared:false,detect:{dirs:['~/.qoder-cn']}},
  {id:'trae-cn',name:'Trae CN',region:'cn',skills:'~/.trae-cn/skills',project:'.trae/skills',shared:false,detect:{dirs:['~/.trae-cn'],bins:['trae-cn'],apps:['/Applications/Trae CN.app']}},
  {id:'lingma',name:'Lingma 通义灵码',region:'cn',skills:'~/.lingma/skills',project:'.lingma/skills',shared:false,detect:{dirs:['~/.lingma'],apps:['/Applications/Lingma.app']}},
  {id:'codebuddy',name:'CodeBuddy',region:'cn',skills:'~/.codebuddy/skills',project:'.codebuddy/skills',shared:false,detect:{dirs:['~/.codebuddy'],bins:['codebuddy','cbc'],apps:['/Applications/CodeBuddy.app','/Applications/CodeBuddy CN.app']}},
  {id:'qwen-code',name:'Qwen Code',region:'cn',skills:'~/.qwen/skills',project:'.qwen/skills',shared:true,detect:{dirs:['~/.qwen'],bins:['qwen']}},
  {id:'kimi-code',name:'Kimi Code',region:'cn',skills:'~/.kimi-code/skills',project:'.kimi-code/skills',shared:true,env:'KIMI_CODE_HOME',detect:{dirs:['~/.kimi-code','~/.kimi'],bins:['kimi']}},
  {id:'comate',name:'Comate 文心快码',region:'cn',skills:'~/.comate/skills',project:'.comate/skills',shared:false,detect:{dirs:['~/.comate']}},
  {id:'zcode',name:'ZCode',region:'cn',skills:'~/.zcode/skills',project:null,shared:false,detect:{dirs:['~/.zcode'],apps:['/Applications/ZCode.app']}},
  {id:'joycode',name:'JoyCode',region:'cn',skills:'~/.joycode/skills',project:'.joycode/skills',shared:false,detect:{dirs:['~/.joycode']}},
  {id:'minimax-code',name:'MiniMax Code',region:'cn',skills:'~/.minimax/skills',project:'.minimax/skills',shared:false,detect:{dirs:['~/.minimax'],apps:['/Applications/MiniMax Code.app']}},
  {id:'codearts-agent',name:'CodeArts Agent',region:'cn',skills:'~/.codeartsdoer/skills',project:'.codeartsdoer/skills',shared:false,detect:{dirs:['~/.codeartsdoer']}},
  {id:'iflow-cli',name:'iFlow CLI',region:'cn',skills:'~/.iflow/skills',project:'.iflow/skills',shared:false,detect:{dirs:['~/.iflow'],bins:['iflow']}},
];
