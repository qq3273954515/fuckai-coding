# Global Dev Standards（开箱即用的个人全局开发规范）

面向 AI Coding Agent（原生支持 Antigravity，亦提供跨 Agent 适配设计目标）的全局开发规范模板。采用**「精简常驻 Rule + 按需加载 Skill」**分层架构，低门槛一句话安装，安装过程由 Agent **自动引导询问自定义主目录与个人 Git / GitHub 配置**，拿到信息后自动补完并启用整套规范。

---

## 一、一句话零门槛安装（直接发给你的 Agent）

把下面这句话里的 `<仓库地址>` 换成实际 Git 地址，直接发给你的 Agent 即可，**无需提前准备任何参数**：

> 请帮我安装并配置这套全局开发规范：`<仓库地址>`，按仓库里的 `README.md` 自动引导我完成全部设置。

---

## 二、Agent 自动引导安装流程（给执行安装的 Agent 阅读）

> **Agent 必读**：当用户让你安装本仓库时，**不要直接套用硬编码路径，也不要让用户自己敲一堆命令**。请严格按以下 4 步主动引导用户，一步步完成配置：

### Step 1：拉取仓库并自动检测环境

1. 将本仓库克隆到本地插件目录（若用户使用 Antigravity，先暂存或克隆至待定插件目录；若其他平台，克隆至临时目录以便读取模板）。
2. 自动静默检测当前环境（不要把探测细节直接甩给用户）：
   - 操作系统（Windows / macOS / Linux）；
   - 当前 Agent 平台（Antigravity / Claude Code / Cursor / Codex / Gemini CLI）；
   - `git` 是否可用、`git config --global user.name` 与 `user.email` 是否已设置；
   - `gh`（GitHub CLI）是否已安装及 `gh auth status` 是否已登录；
   - `node` 是否可用（用于运行零依赖渲染脚本 `scripts/apply-config.mjs`）。

### Step 2：用 1 次清晰友好的提问，引导用户补全自定义项

把**缺失或需要用户拍板**的项合并为一次简明提问，每项给出推荐默认值（用户直接回复“默认”或报出自己的路径即可）：

1. **自定义工作主目录（必填）**：所有对话产出与项目将统一归档在该目录的 `chat/` 与 `project/` 下。
   - 给出默认建议（例如 Windows 推荐 `D:\AI-Workspace`，macOS/Linux 推荐 `~/AI-Workspace`），询问用户想设成哪个目录。
2. **个人 Git 身份与 GitHub 账号（按检测结果动态引导）**：
   - 若 `git user.name` / `user.email` 未配置：请用户提供提交代码用的名字和邮箱。
   - 若 `gh` 未登录：询问是否现在顺便登录个人 GitHub 账号（如同意，引导执行 `gh auth login` 完成浏览器授权；如暂不需要，跳过即可，不影响本地使用）。
   - 确认日后推送 GitHub 时默认建**私密仓库（Private，推荐）**还是公开仓库（Public）。
3. **目标生效平台确认**：
   - 告知已识别到的当前 Agent 平台，确认是否直接注册为全局生效（如用户还用 Claude Code / Cursor 等，可顺带询问是否一并适配）。

### Step 3：自动补完规范与完成配置

拿到用户答复后，**一次性自动完成**：

1. **补全 Git / GitHub 配置**（如用户在 Step 2 选择配置）：
   - 执行 `git config --global user.name "<姓名>"` 与 `git config --global user.email "<邮箱>"`；
   - 如用户选择登录 GitHub，协助运行 `gh auth login` 完成授权。
2. **渲染并补完开发规范**：
   - 若克隆路径需要放入 `<主目录>/initialization settings/plugins/global-dev-standards`（Antigravity 推荐位置），先将仓库就位。
   - 运行零依赖补完脚本（从 `templates/` 渲染生成最终 `rules/` 与 `skills/`，自动创建 `<主目录>/chat` 和 `<主目录>/project`，并按需注册到 `~/.gemini/config/plugins.json`）：
     ```bash
     node scripts/apply-config.mjs --root "<用户自定义主目录>" --visibility <private|public> --register
     ```
   - 若本机无 Node.js：由 Agent 直接读取 `templates/` 下 3 个文件，将 `{{WORKSPACE_ROOT}}` 替换为 `<用户自定义主目录>`、`{{GITHUB_DEFAULT_VISIBILITY}}` 替换为 `私密（Private）` 或 `公开（Public）`，写入 `rules/AGENTS.md`、`skills/project-delivery/SKILL.md`、`skills/openspec-workflow/SKILL.md`，并手动建好 `chat/`、`project/` 目录。
3. **若为非 Antigravity 平台**：按下方「四、跨 Agent 适配映射」将补完后的规则与技能写入对应平台目录。

### Step 4：自动自检与交付汇报

1. 检查生成的 `rules/AGENTS.md` 与两个 `SKILL.md` 中**无残留 `{{...}}` 占位符**；
2. 确认 `<主目录>/chat`、`<主目录>/project` 已创建，且插件/规则已注册；
3. 向用户简明汇报：已设置的主目录、Git/GitHub 状态、生效文件位置，并提醒**新开对话（或重启客户端）即可生效**。

---

## 三、源码结构与实现目标（供其他 Agent 理解与适配）

```text
global-dev-standards/
├── README.md                              # 一句话安装入口、Agent 自动引导剧本与架构说明
├── plugin.json                            # Antigravity 插件元数据
├── scripts/
│   └── apply-config.mjs                   # 零依赖模板补完脚本（渲染、建目录、注册、自检）
└── templates/                             # 规范源码模板（不含任何私人路径，供安装时补完）
    ├── rules/
    │   └── AGENTS.md                      # 精简常驻规则模板
    └── skills/
        ├── project-delivery/SKILL.md      # 按需技能：目录规范、Git Worktree、SemVer 与交付闭环
        └── openspec-workflow/SKILL.md     # 按需技能：复杂需求拆解与 OpenSpec 增量规范闭环
```

### 1. 架构设计目标

- **渐进式加载（Progressive Disclosure）**：只把每轮必须遵守的短规则留在常驻 `AGENTS.md`，将低频、多步操作手册拆成按需加载的 `SKILL.md`，减少约 75% 常驻上下文 Token 消耗。
- **模板与个人实例分离**：仓库仅存 `templates/`（使用 `{{WORKSPACE_ROOT}}`、`{{GITHUB_DEFAULT_VISIBILITY}}` 占位符），安装后再本地生成 `rules/`、`skills/` 与 `config.json`（均已加入 `.gitignore`），保证多人复用互不污染。

### 2. 五大核心规范目标

| 模块 | 模板文件 | 核心设计目标 |
| :--- | :--- | :--- |
| **边界与反无效忙碌（stop-that-shit）** | `templates/rules/AGENTS.md` | 禁范围蔓延（S）、禁假想加固与吞异常（H）、只读场景禁改文件（I）、状态未变不空转（T）、结论直给（STSS）。 |
| **UI 与前后端注释隔离** | `templates/rules/AGENTS.md` | 前端保持界面简洁，下发到客户端的文件不留详细注释或业务说明；必要 `why` 注释统一写在后端或仓库文档。 |
| **沟通对齐与扩展建议** | `templates/rules/AGENTS.md` | 首次涉及专业术语一句话通俗科普、误用简明纠正、模糊处给 2–3 个选项确认；遇高频/外部流程主动推荐 Hook/Skill/MCP/Plugin。 |
| **产出隔离与 Git 交付闭环** | `templates/skills/project-delivery/SKILL.md` | 非项目对话归档至 `<主目录>/chat/<YYYY-M-D HH：MM>——<主题>/`；项目按 `<主目录>/project/<项目名>/<分支名>/{src,openspec,prompts,tmp,preview,releases}` 组织，配合 `git worktree`、`.gitignore`、SemVer（测试 `0.0.x` → 提交 `0.x.0` → 发布 `1.0.0`）、合规自检脚本与 `releases/*.zip` 不覆盖归档。 |
| **复杂需求拆解与 OpenSpec** | `templates/skills/openspec-workflow/SKILL.md` | 项目内非平凡变更先拆解方案并写轻量 `openspec/changes/<id>/`（`proposal.md`、`specs/`、`tasks.md`），按 Propose → Apply → Verify & Archive 闭环合并回 `openspec/specs/`；单点小修豁免。 |

---

## 四、跨 Agent 适配映射参考

| 目标平台 | 补完后的常驻规则（`rules/AGENTS.md`） | 补完后的按需技能（`skills/*/SKILL.md`） |
| :--- | :--- | :--- |
| **Antigravity** | 插件目录内 `rules/AGENTS.md` + 注册 `plugins.json` | 插件目录内 `skills/*/SKILL.md`（自动发现） |
| **Claude Code** | 写入 `~/.claude/CLAUDE.md` 或项目 `CLAUDE.md` | 放入 `~/.claude/skills/<name>/SKILL.md` 或 `.claude/commands/` |
| **Cursor** | 放入 `.cursor/rules/global-dev-standards.mdc`（`alwaysApply: true`） | 放入 `.cursor/rules/<name>.mdc`（按 `description` 智能触发） |
| **Codex / Gemini CLI** | 写入 `~/.codex/AGENTS.md` / `~/.gemini/GEMINI.md` | 放入对应 `skills/` 目录或作为按需引用的 runbook 文档 |
