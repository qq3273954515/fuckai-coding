# fuckai-coding — AI 个人全局开发规范与自定义部署套件

面向 AI Coding Agent（原生支持 **Antigravity**，同时适配 **Claude Code / Cursor / Codex / Gemini CLI**）的完整个人全局开发规范仓库。

核心特点：
- **一句话安装**：复制一句话发给你的 AI，无需手动敲命令。
- **引导式自定义部署**：安装过程中由 AI 主动探测本机环境，集中询问并帮你配置**自定义工作主路径、Git 账号、GitHub 登录与默认仓库可见性、默认主分支名、子目录名、生效平台与配套插件联动**。
- **分层按需加载（省 Token）**：采用「精简常驻 Rule + 按需加载 Skill」架构，常驻上下文极短，低频工程流程命中场景才按需展开，减少约 75% 的每轮固定 Token 消耗。
- **模板与个人实例彻底分离**：仓库只存不含任何私人路径的 `templates/`，安装时在本地渲染生成最终规则与 `config.json`（均被 `.gitignore` 忽略），跨机器/多人复用互不污染。

---

## 一、一句话安装（直接发给你的 AI）

把下面这句话原样发给你的 AI Coding Agent 即可自动引导部署**全局开发规范（`master` 分支）**，并**顺便一并安装独立按需审查插件 `code-review-kit`（`code-review-kit` 分支，零常驻 Token 开销）**：

> 请帮我安装并部署开发规范仓库 `https://github.com/qq3273954515/fuckai-coding.git`（含同仓库 `code-review-kit` 分支的审查插件），严格按照仓库里的 `INSTALL_FOR_AI.md` 检测我的本机环境并引导我完成所有自定义配置。

> **私密仓库提示**：本仓库为私密（Private）仓库。如果当前机器还没登录 GitHub，AI 会在第一步自动引导你执行 `gh auth login` 或使用 SSH / HTTPS 凭据完成授权拉取。

---

## 二、给 AI 看的安装说明

给执行安装的 AI Agent 阅读的完整操作手册已独立放在 **[INSTALL_FOR_AI.md](./INSTALL_FOR_AI.md)**，包含：
- **Step 0**：私密仓库拉取与权限处理（`gh repo clone` / `git clone`）
- **Step 1**：静默探测操作系统、Agent 平台、Git 身份、GitHub CLI 登录状态、Node.js 与已装配套插件
- **Step 2**：把所有允许自定义的项目合并为 **1 次清晰提问**，给出探测值与默认推荐项
- **Step 3**：自动配置 Git / GitHub、落位插件目录并执行零依赖渲染脚本（附无 Node.js 时的手动替换回退方案）
- **Step 4**：Antigravity / Claude Code / Cursor / Codex / Gemini CLI 跨平台写入映射
- **Step 5**：占位符残留检查、目录验证与交付汇报

如果你想手动运行渲染脚本，也可以直接执行：

```bash
node scripts/apply-config.mjs \
  --root "D:\AI-Workspace" \
  --visibility private \
  --branch master \
  --chat-dir chat \
  --project-dir project \
  --companions none \
  --register
```

---

## 三、允许自定义的配置项目清单

安装过程中 AI 会逐项核对以下自定义项；你可以全部按默认值走，也可以只改自己关心的几项（日后随时可重跑 `apply-config.mjs` 覆盖更新）：

| 编号 | 自定义项目 | 是否必填 | 作用说明 | 默认推荐值 | 生效位置 / 执行方式 |
| :---: | :--- | :---: | :--- | :--- | :--- |
| 1 | **工作主目录（`--root`）** | 必填 | 所有非项目聊天产出与工程项目的统一根目录，防止文件散落桌面或临时目录 | Windows：`D:\AI-Workspace`<br>macOS/Linux：`~/AI-Workspace` | 渲染替换 `{{WORKSPACE_ROOT}}`（自动适配 `\` 或 `/` 分隔符），并自动创建下级目录 |
| 2 | **Git 提交身份（姓名 / 邮箱）** | 推荐 | 本地 `git commit` 使用的作者名与邮箱 | 优先保留本机已有 `git config --global`；缺失时引导填写 | 执行 `git config --global user.name` 与 `user.email` |
| 3 | **GitHub 账号与 CLI 登录** | 可选 | 用于后续一键建仓、推代码、打 Release 与拉取私密仓 | 自动检测 `gh auth status`；未登录时询问是否授权 | 引导执行 `gh auth login`（跳过不影响纯本地开发） |
| 4 | **GitHub 默认仓库可见性（`--visibility`）** | 可选 | 新项目首次推送到 GitHub 时的默认权限防误公开 | `private`（私密，强烈推荐）<br>可选 `public` | 渲染替换 `{{GITHUB_DEFAULT_VISIBILITY}}` 写入规则与交付技能 |
| 5 | **默认主分支名（`--branch`）** | 可选 | 新建项目初始化 Git 仓库与 Worktree 主目录时的分支名 | `master`<br>可选 `main` 等自定义名称 | 渲染替换 `{{DEFAULT_BRANCH}}`，用于 `git init -b` 与版本号前缀 |
| 6 | **工作区子目录名（`--chat-dir` / `--project-dir`）** | 可选 | 主目录下区分“非项目聊天产出”与“正式工程项目”的两个一级目录名 | `chat` / `project` | 渲染替换 `{{CHAT_DIR}}` / `{{PROJECT_DIR}}` 并自动创建对应目录 |
| 7 | **目标生效 AI 平台** | 必填 | 决定规则与技能注册到哪些工具（支持同时配置多个） | 自动识别当前对话平台（如 Antigravity） | Antigravity 自动注册 `~/.gemini/config/plugins.json`；其他平台按映射表写入 |
| 8 | **配套审查插件 `code-review-kit` 与工具联动（`--companions`）** | 推荐 | 决定是否同时从本仓库 `code-review-kit` 分支安装纯按需审查插件（`/code-review`、`/code-audit`、`/tech-debt`，零常驻规则），以及是否联动 `agy-fast`、`antigravity-sidecar-studio` | 默认推荐安装 `code-review-kit`；其他插件按本机探测结果自动勾选 | 自动克隆 `code-review-kit` 分支至同级插件目录，并渲染替换 `{{COMPANION_RULE}}` |

> 本地渲染结果会记录在仓库根目录下被 `.gitignore` 忽略的 `config.json` 中，方便随时查看当前生效参数，绝不会被误提交回 Git。

---

## 四、完整的开发规范与逐项作用详解

整套规范由 **1 份常驻精简规则（`templates/rules/AGENTS.md`）** + **2 个按需加载技能（`project-delivery`、`openspec-workflow`）** 组成。下面把**每一条规范的具体内容与它到底解决什么问题（详细作用）**全部说清楚。

### 模块 1：产出路径隔离与技能触发锚点（常驻规则 §1）

- **规范内容**：
  - 所有产出必须落在 `<主目录>` 下：非项目聊天产物进 `<主目录>/<chat>/<YYYY-M-D HH：MM>——<主题>/`，项目进 `<主目录>/<project>/<项目名>/<主分支|分支名>/`。
  - **在项目目录下新建任何源码、脚本或产物文件前**，必须先读取并遵守 `project-delivery` 技能。
  - 禁止提交密钥/凭据；未经明确确认，禁止执行 `git reset --hard`、`git push --force` 或更改仓库可见性推送 GitHub。
  - 复杂/跨模块需求须先读取并遵守 `openspec-workflow` 技能。
- **详细作用（解决什么痛点）**：
  - **根治文件乱丢**：防止 AI 把脚本、报告、临时测试文件随手写到桌面、系统临时目录或错误的工作区。
  - **防止“先写完再搬家”**：把触发点提前到“新增任何文件之前”，避免 AI 先把目录建歪了、代码写散了，事后再来回迁移。
  - **守住 Git 与安全红线**：硬性拦住误推 `.env`/API Key、误建公开仓库以及破坏远端提交历史的危险操作。

### 模块 2：极简工程与反无效忙碌（`Coding Discipline` + `stop-that-shit`，常驻规则 §2）

已去重整合 `ponytail` 极简编码铁律与 `stop-that-shit` 反无效忙碌守则，专门治 AI 写代码时“过度设计、漏改调用方、改完不测、乱动无关文件”等常见毛病：

| 守则 | 规范内容 | 详细作用（解决什么痛点） |
| :--- | :--- | :--- |
| **动手前查全量影响面** | 改代码前列出所有调用方、测试、配置与数据边界；修 Bug 先全仓排查调用方，在共享根因处一次修完。 | 防止 AI 只改眼前一处而把其他调用方改挂，或只在症状表面打补丁。 |
| **最小完整改动阶梯** | 按顺序取第一个完整可行方案：① 不用写 → ② 复用现成代码 → ③ 标准库/平台能力 → ④ 已装依赖（不为几行代码加新依赖）→ ⑤ 一眼看懂的最简代码。 | 根治 AI 动辄引入重型三方库、手写多层包装器与样板代码的问题。 |
| **S — 禁范围蔓延（Scope）** | 只补全本次需求必需的调用方、迁移与测试；不顺手重构无关代码，不加“为以后留着”的扩展点。 | 防止让 AI 修一个小 Bug，结果顺手改了十几个无关文件引入新故障。 |
| **H — 禁假想加固（Hardening）** | 不写无人读取的防御或假想兼容层；安全、信任边界校验、防数据丢失与真实错误处理**绝不削减**，严禁吞异常或伪报成功。 | 去掉无用兜底代码的同时守住安全红线，杜绝 `try { ... } catch {}` 静默吞错。 |
| **I — 严守意图边界（Intent）** | 只读审查、分析、解释或提问时只给结论，**未经明确授权严禁修改文件**。 | 防止你只是问“这段代码有什么问题”，AI 直接自作主张把文件改了。 |
| **T — 禁任务空转（Thrashing）** | 代码与验收条件没有变化时，不重复读取同一文件、不反复重跑同一测试或无意义自查。 | 防止 AI 陷入死循环或反复确认，白白消耗时间与 Token。 |
| **非平凡逻辑必带验证** | 新增分支、循环、解析、安全/资金逻辑或新脚本，必须留 1 个小测试或 `assert` 自检（单行小修豁免）。 | 防止 AI “写完就交差、一跑就报错”，用最小成本确保核心逻辑可验证。 |
| **STSS — 精简表达** | 结论直给、去废话，保留影响决策的前提与必要风险，并在回复末尾用 **1–2 行**交代未检查项、跳过的方案或需知风险。 | 让回复一眼看懂重点，同时绝不隐瞒未测路径或潜在风险。 |

### 模块 3：UI 设计与前后端注释隔离（常驻规则 §3）

- **规范内容**：
  - **前端保持精简**：UI 只展示用户真正需要的信息与操作，不做多余装饰控件；HTML/模板、JSX/Vue、CSS、前端 JS/TS 等下发到客户端的文件中**严禁写详细注释、业务逻辑说明、内部实现细节或 `shortcut:` 注释**。
  - **注释与技术债归位后端**：后端代码或仓库内部文档中仅用**一行**写清代码本身看不出的 `why`；存在已知限制的权宜方案统一按 `shortcut: <限制>, <何时升级>` 标记（前端妥协统一记在后端或仓库文档，不写入客户端源码）。
- **详细作用（解决什么痛点）**：
  - **防前端信息泄露与注释冲突**：客户端代码对浏览器完全透明，去掉前端文件里的业务注释与 `shortcut:` 债务标记可防止内部设计意图和已知短板直接暴露给前端源码查看者。
  - **显式沉淀技术债**：后端和仓库文档里的 `shortcut:` 标记便于日后统一盘点升级，而不是埋在代码里忘掉。

### 模块 4：沟通协作与主动建议（常驻规则 §4）

- **规范内容**：
  - **模糊处分级处理**：涉及**用户可见行为、交互或架构方向**不明确时不擅自拍板，先给出 **2–3 个带通俗说明的常规选项**，并额外附带 2 个固定选项——**「直接生成一个最小可用方案（MVP，最小可行版本）」**与**「自定义方案」**（若使用自带“其他/Other”输入框的交互组件，直接复用其内置自定义项，不重复列出），确认后再实现；纯内部实现细节直接选最小可用方案并在末尾一句话交代。
  - **术语轻量科普与纠偏**：首次涉及或需求映射到专业术语（如 DOM、Modal、Drawer、Popover、Toast、Skeleton 等）时，在正文括号内用 **≤15 字通俗释义**点明作用（与精简表达兼容）；用户术语用偏时简明纠正。
  - **扩展机制推荐**：遇到重复流程、固定触发或外部系统对接且确有更快、更省 Token 方案时，用 1–2 句话推荐 **Hook（确定性事件拦截）/ Skill（按需工作流）/ MCP（外部或批处理连接）/ Plugin（打包复用）**，经确认后再实施；一次性简单任务不强推。
- **详细作用（解决什么痛点）**：
  - **消解“先问 vs 直接写”的拉扯**：交互与方向类模糊必须先对齐，内部小细节不反复打扰用户，兼顾效率与防返工。
  - **兼顾精简与易懂**：括号内 ≤15 字释义既不拖慢阅读节奏，又能让你随时听懂工程术语。

### 模块 5：多插件协同与冲突裁决（常驻规则 §5）

- **规范内容**：定义 6 层明确优先级裁决链：
  1. **意图与安全底线最高优先**：`stop-that-shit`（I/H）与安全/信任边界/防数据丢失不可削减，高于一切插件规则；
  2. **产出路径与交付唯一权威**：目录落位、Git Worktree、SemVer 与发布流程一律以 `project-delivery` 为准；`openspec/` 归项目分支根目录并由 Git 追踪；
  3. **规模与模糊度分流**：达到明确门槛（跨 ≥2 个模块、改动对外接口/数据结构、或 ≥3 步架构变更）必走 `openspec-workflow`，具体编码仍遵循 §2 最小完整改动；交互/方向模糊按 §4 给常规选项 + 最小可用方案/自定义选项确认，内部细节直接取最小方案；
  4. **前端注释边界覆盖外部编码规则**：即使同时启用 `ponytail` 等编码插件，前端文件仍严禁写入业务说明与 `shortcut:` 注释；
  5. **UI 原型与谷歌设计规范固定语句触发（`stitch`）**：仅当用户明确调用 `/stitch`，或发出「UI 设计 / 前端设计 / 页面设计要符合谷歌设计规范 / Google 设计规范 / Material Design / Stitch 设计规范」等明确指令时才触发，平时静默不干预，且产出仍须服从前端零业务注释与根目录整洁原则；
  6. **配套工具协同**：按安装时的 `--companions` 参数松耦合对接 `code-review-kit`（同仓库独立分支提供的 `/code-review`、`/code-audit`、`/tech-debt` 纯按需只读审查技能，零常驻规则冲突）、`agy-fast`（MCP 批处理工具路由）与 `antigravity-sidecar-studio`（侧边栏预览链接）。
- **详细作用（解决什么痛点）**：
  - **彻底消灭插件规则打架与重复烧 Token**：核心编码哲学已整合进本规范单一权威源，工具类插件（`agy-fast`、`sidecar-studio`）和原型类插件（`stitch`）各司其职、互不越界。

### 模块 6：按需技能 `project-delivery` — 工程化目录、Git Worktree、SemVer 与交付闭环

仅在涉及目录创建、项目初始化、分支管理、版本提交、打包交付或推送 GitHub 时自动加载。

#### 6.1 两种场景的目录规范与每个文件夹的作用

1. **非项目聊天式对话**：`<主目录>/<chat>/<YYYY-M-D HH：MM>——<主题>/`
   - **作用**：调研报告、临时脚本、单次分析等不需要 Git 版本管理的产出按“时间——主题”自动归档；时间冒号强制用**全角冒号 `：`**，确保 Windows 路径完全合法。
2. **项目式对话（方案 B 工程化三级结构）**：`<主目录>/<project>/<项目名>/<分支名>/`
   - `src/` & `tests/`（进 Git）：业务源码、前端界面、构建脚本与单元测试统一收拢，保持项目根目录整洁。
   - `openspec/`（进 Git）：工程规范与需求演进（与 `prompts/` 职责分离，不双份维护）。
   - `prompts/`（进 Git，超大二进制单条忽略）：存放你提供的原始需求素材、样本数据与参考提示词。
   - `tmp/`（不进 Git）：过程草稿与临时文件，随时可清空。
   - `preview/`（不进 Git）：当前最新可运行测试版；构建脚本**直接输出至此**，避免根目录多出冗余 `dist/` 或 `build/`。
   - `releases/`（不进 Git）：历史正式交付 `.zip` 归档，文件名带版本号且**永不覆盖旧版**，随时可回滚任意历史交付物。

#### 6.2 Git Worktree 多分支并行工作流与 `.gitignore` 底线

- **做法**：主分支在 `<项目名>/<主分支>/` 执行 `git init -b <主分支>`；子分支通过 `git worktree add ../<分支名> -b <分支名>` 建为平级独立文件夹，并补齐规范目录；合并清理前先核对未跟踪目录无待留存文件。
- **详细作用**：不同功能分支天然物理隔离，你可以同时开多个 AI 会话并行开发不同分支，彻底告别 `git stash` 和切分支引发的构建缓存冲突。
- **`.gitignore` 强制 5 条规则**：`tmp/`、`preview/`、`releases/`、`.env`、`*.local`，防脏文件与敏感密钥进入 Git 历史。

#### 6.3 SemVer + 分支名三段式版本号递进

| 阶段 | 版本格式 | 触发条件 | 详细作用 |
| :--- | :--- | :--- | :--- |
| **本地测试迭代** | `<分支名>-v0.0.1` → `v0.0.2` … | 开发过程中的每次测试调整 | 清晰区分本地迭代小版本 |
| **确认提交/交付** | `<分支名>-v0.1.0` → `v0.2.0` … | **仅当用户明确说“提交/交付”时**进位（禁止 AI 擅自提前打 `0.x.0`） | 明确标记里程碑，同步触发 `releases/*.zip` 归档与合规自检 |
| **推送 GitHub 发布** | `v1.0.0` | 用户明确确认推送及发布渠道（正式版主分支 / 测试版 `preview` 分支） | 严格区分本地开发版与对外/远端发布版，默认私密防误泄露 |

#### 6.4 交付闭环与合规自检脚本（`check-project.mjs`）

- 确认提交时自动走 5 步闭环：归档未完成的 `openspec/changes` → 按规则 `git commit` + `git tag` → 打包 `releases/<项目名>-<版本>.zip` → 运行 `check-project.mjs` 校验 4 个规范目录、`.gitignore` 5 条必备规则、是否残留冗余 `dist/`/`build/` 或空置 `preview/` → 按需推送 GitHub。
- **详细作用**：用确定性脚本替代人工肉眼核对，确保每个交付项目目录规整、零密钥泄露、归档完整。

### 模块 7：按需技能 `openspec-workflow` — 复杂需求拆解与增量规范驱动开发

参考 [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec)，仅在项目内的**非平凡变更**（新功能、跨模块改造、接口/架构调整、多步骤复杂需求）时触发。

- **明确豁免边界**：单文件小修、文案微调、明确单点 Bug、只读审查问答以及非项目 `chat/` 对话**全部豁免**，不搞形式主义。
- **四步闭环（Propose → Apply → Verify & Archive → Progress HTML）**：
  1. **Propose（先拆解再写码）**：在 `openspec/changes/<change-id>/` 下创建轻量的 `proposal.md`（目的/范围/非目标）、`specs/`（只写 `ADDED` / `MODIFIED` / `REMOVED` 增量）、`tasks.md`（支持 `[x]` 已实现、`[~]` 部分实现、`[ ]` 未实现、`[-]` 暂缓），先与你对齐方案和取舍。
  2. **Apply（分步实现与勾选）**：确认后再按任务逐阶段编码验证，完成一项勾选一项。
  3. **Verify & Archive（验收合并归档）**：核对实现与规范一致后，将变更移入 `openspec/changes/archive/YYYY-MM-DD-<change-id>/`，并将增量合并回权威规范 `openspec/specs/`。
  4. **可视化进度看板（`openspec/progress.html`）**：运行内置零依赖脚本 `scripts/render-progress.mjs`，自动把 `openspec/changes/`、`archive/`、`specs/`（以及可选的 `requirements.json`）汇总成单文件离线 HTML 进度看板（顶部统计卡片、彩色分段进度条、状态/阶段筛选、实时搜索、打印友好），双击即可一眼看清项目全貌与最新进度。
- **详细作用（解决什么痛点）**：
  - **防止 AI 面对大需求蒙头乱写**：强迫先把边界、取舍和步骤摊开确认，大幅降低架构漂移和整片返工。
  - **沉淀可版本化的项目说明书**：每次功能演进都自动更新 `openspec/specs/`，以后新开对话或换新 AI 接手项目时，看一眼 `openspec/specs/` 就能秒懂全貌。

---

## 五、仓库分支与目录结构

本仓库采用**双分支独立插件结构**（一句话安装默认同时部署两个插件，零冲突）：

- **`master` 分支（全局开发规范主体 `fuckai-coding`）**：常驻精简规则 + `project-delivery` + `openspec-workflow`（含进度 HTML 看板脚本）。
- **`code-review-kit` 分支（独立按需审查插件 `code-review-kit`）**：零常驻规则（0 常驻上下文开销），提供 `/code-review`（改动审查）、`/code-audit`（全仓体检）、`/tech-debt`（技术债盘点）三个严格只读技能。

```text
fuckai-coding/ (master 分支)
├── README.md                                              # 完整规范详解、一句话安装入口与自定义配置总览
├── INSTALL_FOR_AI.md                                      # 给 AI 看的引导式自动部署操作剧本
├── plugin.json                                            # Antigravity 插件元数据
├── scripts/
│   └── apply-config.mjs                                   # 零依赖模板渲染、目录初始化、插件注册与自测脚本
└── templates/                                             # 纯净模板（不含私人路径，安装后渲染到本地）
    ├── rules/
    │   └── AGENTS.md                                      # 常驻精简规则模板
    └── skills/
        ├── project-delivery/
        │   ├── SKILL.md                                   # 路径、Git Worktree、SemVer 与交付闭环技能模板
        │   └── scripts/check-project.mjs                  # 项目目录与 .gitignore 合规自检脚本
        └── openspec-workflow/
            ├── SKILL.md                                   # 复杂需求拆解、OpenSpec 增量规范与 HTML 进度看板技能模板
            └── scripts/render-progress.mjs                # 零依赖 OpenSpec 进度 HTML 看板生成脚本

code-review-kit/ (code-review-kit 分支)
├── plugin.json                                            # 独立插件元数据（无 rules/ 目录，零常驻开销）
├── README.md                                              # 插件说明
└── skills/
    ├── code-review/SKILL.md                               # /code-review 改动与调用方审查
    ├── code-audit/SKILL.md                                # /code-audit 全仓深度体检
    └── tech-debt/SKILL.md                                 # /tech-debt 技术债与前端违规注释扫描
```

---

## 六、跨 Agent 平台支持概览

| 平台 | 生效方式 |
| :--- | :--- |
| **Antigravity** | 原生插件目录加载（`rules/AGENTS.md` + `skills/*/SKILL.md`）+ 自动注册 `~/.gemini/config/plugins.json` |
| **Claude Code** | 规则写入 `~/.claude/CLAUDE.md`，技能写入 `~/.claude/skills/<name>/SKILL.md` |
| **Cursor** | 规则写入 `.cursor/rules/fuckai-coding.mdc`（`alwaysApply: true`），技能写入 `.cursor/rules/<name>.mdc` |
| **Codex / Gemini CLI** | 规则写入 `~/.codex/AGENTS.md` 或 `~/.gemini/GEMINI.md`，技能放入对应 `skills/` 目录 |

具体写入步骤与回退策略见 [INSTALL_FOR_AI.md](./INSTALL_FOR_AI.md)。
