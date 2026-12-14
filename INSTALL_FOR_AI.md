# INSTALL_FOR_AI — 给 AI Agent 看的引导式安装与自定义部署剧本

> **AI 执行铁律**：当用户把本仓库（`https://github.com/qq3273954515/fuckai-coding.git`）交给你安装时：
> 1. **严禁**直接套用任何硬编码私人路径（如某个开发者的本机目录）。
> 2. **严禁**把一堆零散命令甩给用户自己敲。
> 3. **严禁**未经用户确认擅自覆写其已有的全局 `git config`。
> 4. 必须严格按以下 **Step 0 → Step 5** 完成静默探测、一次性友好引导、自动渲染部署与自检汇报。

---

## Step 0：拉取仓库（兼容私密仓库权限）

1. 若你尚未在本地看到本仓库文件，先确定暂存/克隆位置（可先克隆到临时目录，待 Step 2 拿到用户自定义主目录后再移动到位）。
2. 因为本仓库默认是**私密仓库**，按以下优先级拉取：
   - 优先检查 `gh auth status`：若已登录且有权限，直接执行 `gh repo clone qq3273954515/fuckai-coding <目标目录>`；
   - 否则尝试 `git clone https://github.com/qq3273954515/fuckai-coding.git <目标目录>`（或 SSH 地址）；
   - 若拉取返回认证失败（401 / 403 / Repository not found），**暂停并友好引导用户先完成登录**：运行 `gh auth login` 或配置 SSH Key / Personal Access Token，授权完成后继续。

---

## Step 1：静默环境探测（不要把原始探测日志直接刷屏给用户）

使用命令行/文件工具静默探测以下信息，供 Step 2 填表与做智能推荐：

1. **操作系统**：Windows / macOS / Linux。
2. **当前 AI Agent 平台**：Antigravity / Claude Code / Cursor / Codex / Gemini CLI。
3. **Git 全局配置**：
   - `git --version`
   - `git config --global user.name`
   - `git config --global user.email`
4. **GitHub CLI 状态**：
   - `gh --version`
   - `gh auth status`（确认是否已登录及当前 GitHub 账号名）
5. **Node.js 可用性**：
   - `node -v`（有 Node.js 则直接调用零依赖脚本 `scripts/apply-config.mjs`；无则走手动模板替换回退流程）
6. **已安装的配套插件**（可选，主要针对 Antigravity）：
   - 检查 `~/.gemini/config/plugins.json` 或常见插件目录中是否存在 `ponytail`、`agy-fast`、`antigravity-sidecar-studio`。

---

## Step 2：一次性引导用户确认自定义配置项

将所有**允许自定义的项目**整理为 **1 次清晰、紧凑的友好提问**发给用户。对已探测到的项直接展示当前值，对未设置的项给出推荐默认值，并明确告诉用户：**可以直接回复“全部默认，主路径改为 XXX”来一键确认**。

提问清单必须覆盖以下 7 组自定义项：

1. **工作主目录（必填，`--root`）**
   - 说明：以后所有非项目对话产出和项目源码都将统一放在该目录下。
   - 推荐默认：Windows 推荐 `D:\AI-Workspace`（或用户习惯的数据盘路径），macOS/Linux 推荐 `~/AI-Workspace`。
2. **Git 账号身份（`git user.name` / `user.email`）**
   - 若已探测到全局配置：展示当前 `user.name` 与 `user.email`，询问**保持不变**还是**修改为新账号**。
   - 若未配置：请用户提供提交代码使用的姓名和邮箱。
3. **GitHub 账号登录（`gh`）与默认仓库可见性（`--visibility`）**
   - 若 `gh` 已登录：展示当前账号，确认是否继续使用；
   - 若 `gh` 未登录或未安装：询问是否现在引导登录（`gh auth login`），或暂时跳过（不影响本地使用）；
   - 确认日后新建并推送 GitHub 仓库时默认设为 **私密（`private`，推荐）** 还是 **公开（`public`）**。
4. **默认主分支名（`--branch`）**
   - 推荐默认：`master`（可选改为 `main`）。
5. **工作区子目录名（`--chat-dir` / `--project-dir`）**
   - 推荐默认：非项目聊天目录 `chat`，项目目录 `project`（如无特殊偏好直接默认即可）。
6. **目标生效 AI 平台**
   - 展示已识别的当前平台，确认是否注册为全局生效；并询问是否顺便同步适配其他常用工具（如 Claude Code / Cursor / Codex / Gemini CLI）。
7. **配套插件联动（`--companions`）**
   - 说明：核心极简编码铁律（原 `ponytail` 精华）已去重内置于本规范，无需额外安装即可生效。
   - 若探测到已安装 `agy-fast` / `antigravity-sidecar-studio` / `ponytail`（按需审查技能）：默认开启对应协同引用；
   - 若均未安装：默认 `none`（自动使用通用精简协同文案，不引入失效引用）。

> **交互原则**：如果用户偏好极简回复，不要反复追问非必填项；未明确修改的选填项一律采用推荐默认值。

---

## Step 3：自动执行自定义部署

收到用户确认后，按顺序自动完成以下操作：

### 3.1 配置 Git / GitHub（仅在用户要求新增或修改时执行）

```bash
git config --global user.name "<用户确认的姓名>"
git config --global user.email "<用户确认的邮箱>"
```

- 如用户在 Step 2 选择现在登录 GitHub，协助引导执行 `gh auth login` 完成浏览器授权。

### 3.2 插件目录就位（Antigravity 推荐路径）

- 若目标平台包含 **Antigravity**，建议将本仓库放在：
  `<用户自定义主目录>/initialization settings/plugins/fuckai-coding`（或用户指定的统一插件目录下）。
- 若目标平台仅为其他 Agent（如 Claude Code / Cursor），可直接保留在用户指定目录或临时目录，完成渲染与拷贝即可。

### 3.3 运行零依赖渲染脚本（推荐）

进入仓库根目录执行（按用户在 Step 2 的选择传入对应参数）：

```bash
node scripts/apply-config.mjs \
  --root "<用户自定义主目录>" \
  --visibility <private|public> \
  --branch <master|main> \
  --chat-dir <chat> \
  --project-dir <project> \
  --companions <none|ponytail,agy-fast,sidecar-studio> \
  --register
```

说明：
- `--register` 仅在目标包含 Antigravity 时传入，会自动将本插件父目录去重写入 `~/.gemini/config/plugins.json`（Antigravity 会跳过 Windows NTFS Junction，因此必须使用 `plugins.json` 注册）。
- 脚本会自动：
  1. 校验无残留 `{{...}}` 占位符；
  2. 生成本地 `rules/AGENTS.md`、`skills/project-delivery/SKILL.md`、`skills/project-delivery/scripts/check-project.mjs`、`skills/openspec-workflow/SKILL.md`、`skills/openspec-workflow/scripts/render-progress.mjs`；
  3. 写入本地配置快照 `config.json`（已被 `.gitignore` 忽略）；
  4. 自动创建 `<主目录>/<chatDir>` 与 `<主目录>/<projectDir>`（如需跳过可加 `--no-init-dirs`）。

### 3.4 无 Node.js 时的手动替换回退方案

如果目标机器未安装 Node.js，请由你（AI Agent）直接读取 `templates/` 下 5 个文件并写入根目录对应位置（`rules/`、`skills/`），手动完成全部占位符替换：

| 占位符 | 替换规则 |
| :--- | :--- |
| `{{WORKSPACE_ROOT}}` | 用户自定义主目录（去掉末尾斜杠） |
| `{{SEP}}` | Windows 路径用 `\`，macOS/Linux 或 `~` 路径用 `/` |
| `{{CHAT_DIR}}` | 用户确认的非项目对话目录名（默认 `chat`） |
| `{{PROJECT_DIR}}` | 用户确认的项目目录名（默认 `project`） |
| `{{DEFAULT_BRANCH}}` | 用户确认的默认主分支名（默认 `master`） |
| `{{GITHUB_DEFAULT_VISIBILITY}}` | `私密（Private）` 或 `公开（Public）` |
| `{{COMPANION_RULE}}` | 根据已装配套插件拼接协同说明；未装则填：`优先选用当前平台最高效的批量读写与只读检索工具；核心极简编码原则已内置于本规范 §2。` |

同时手动创建 `<主目录>/<chatDir>` 与 `<主目录>/<projectDir>`，并按需手动更新 `~/.gemini/config/plugins.json`。

---

## Step 4：跨 Agent 平台写入映射

根据用户选择的平台，将 Step 3 生成的 `rules/AGENTS.md` 与 `skills/*/SKILL.md` 落位到对应位置：

| 目标平台 | 常驻规则落位（来自 `rules/AGENTS.md`） | 按需技能落位（来自 `skills/*/SKILL.md`） |
| :--- | :--- | :--- |
| **Antigravity** | 保留在插件目录 `rules/AGENTS.md` + 通过 `plugins.json` 注册父目录 | 保留在插件目录 `skills/*/SKILL.md`（自动发现） |
| **Claude Code** | 追加或写入 `~/.claude/CLAUDE.md`（切勿覆盖用户已有其他规则） | 拷贝至 `~/.claude/skills/project-delivery/SKILL.md` 与 `~/.claude/skills/openspec-workflow/SKILL.md`（连同 `scripts/check-project.mjs`） |
| **Cursor** | 写入 `.cursor/rules/fuckai-coding.mdc`（frontmatter 设 `alwaysApply: true`） | 写入 `.cursor/rules/project-delivery.mdc` 与 `.cursor/rules/openspec-workflow.mdc`（保留 `description` 按需触发） |
| **Codex** | 追加或写入 `~/.codex/AGENTS.md` | 拷贝至 `~/.codex/skills/` 或项目技能目录 |
| **Gemini CLI** | 追加或写入 `~/.gemini/GEMINI.md` | 拷贝至对应 `skills/` 目录或作为按需引用手册 |

> **安全提醒**：向已有的 `CLAUDE.md` / `AGENTS.md` / `GEMINI.md` 写入时，必须先读取原文件并**增量追加**（使用明确分隔标题），绝不能直接覆盖用户原有的其他个人规则。

---

## Step 5：自动自检与交付汇报

部署完成后执行以下 4 项快速校验，全部通过后再向用户汇报：

1. **占位符检查**：搜索生成的 `rules/AGENTS.md` 与两个 `SKILL.md`，确认 **0 残留** `{{...}}`。
2. **目录检查**：确认 `<主目录>/<chatDir>` 与 `<主目录>/<projectDir>` 已存在。
3. **注册/落位检查**：确认目标平台配置文件（如 `~/.gemini/config/plugins.json` 或 `~/.claude/CLAUDE.md`）已生效且 JSON/Markdown 语法合法。
4. **简明汇报**：用简洁清单告知用户：
   - 已配置的工作主目录与子目录；
   - 当前生效的 Git 身份与 GitHub 登录/默认可见性状态；
   - 规则与技能实际落位路径；
   - 日后修改任意自定义项的重跑命令；
   - 提醒用户：**新开一个对话（或重启客户端）即可让新规范全局生效**。
