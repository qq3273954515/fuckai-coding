---
name: project-delivery
description: >-
  当在 {{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}} 下新增任何源码、脚本或产物文件前，或用户要求存放对话/项目产出到 {{WORKSPACE_ROOT}}、创建 {{CHAT_DIR}} 主题目录、初始化新项目或 git worktree 分支、配置 .gitignore、推进 SemVer 版本号、提交/打包交付版本（releases/*.zip + git tag）或推送 GitHub 发布时，使用本技能。
---

# 项目路径、Git 工作流与交付规范（方案 B 工程化标准）

所有最终产出、过程临时文件、`.md` 说明、记忆（memory）文件均须存放在 `{{WORKSPACE_ROOT}}{{SEP}}` 对应子路径下，不得散落在其他目录。

## 1. 产出目录规范

### 1.1 非项目聊天式对话（`{{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}`）

`{{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}` 不使用 Git，全部产出统一存放在：

```text
{{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}<YYYY-M-D HH：MM>——<主题>{{SEP}}
```

- 按当前聊天时间与内容自动命名（如 `{{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}2026-12-8 18：00——themeA`）。
- 时间冒号**必须使用全角冒号 `：`**（兼容 Windows 路径限制），日期时间与主题之间用双破折号 `——` 连接。

### 1.2 项目式对话（`{{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}}`）

按“项目 → 分支 → 工程化目录”三级结构存放（全小写、零空格，与各语言生态完全兼容）：

```text
{{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}}<项目名>{{SEP}}
├── {{DEFAULT_BRANCH}}{{SEP}}               # 主分支
│   ├── src/ & tests/      # 工程源码与单元测试代码（按语言惯例放根目录，进 Git）
│   ├── openspec/          # 工程规范与需求演进（进 Git）
│   ├── prompts/           # 用户原始素材、数据与参考提示词（进 Git，超大二进制单条忽略）
│   ├── tmp/               # 过程临时文件（不进 Git）
│   ├── preview/           # 当前最新可运行测试版（不进 Git，构建脚本须自动同步至此）
│   └── releases/          # 历史交付版本归档 .zip（不进 Git，不覆盖旧版）
└── <分支名>{{SEP}}               # 子分支（如 feat-ui），目录结构与 {{DEFAULT_BRANCH}} 相同
```

- **根目录整洁原则**：业务源码、前端界面与构建脚本统一收拢在 `src/`（如 `src/ui/`、`src/build.mjs`），单元测试放 `tests/`；构建产物**直接输出到 `preview/`**，不在根目录额外生成冗余的 `dist/` 或 `build/`；根目录仅保留 5 个规范目录 + `src/` + `tests/` + 工具链必需的根配置文件。
- **`prompts/` vs `openspec/`**：`prompts/` 仅存放用户提供的原始素材、数据或参考资料；工程需求与方案演进统一写入 `openspec/`，避免双份维护。
- **`preview/`**：开发迭代时构建脚本直接将最新可运行产物输出至 `preview/`，不可长期空置。
- **`releases/`**：仅在用户明确确认“可以提交代码/交付版本”时触发打包；文件名带版本号，保留所有历史 `.zip` 版本。

## 2. Git 工作流与 `.gitignore`

仅适用于 `{{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}}<项目名>{{SEP}}` 下的项目：

- **主分支初始化**：在 `{{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}}<项目名>{{SEP}}{{DEFAULT_BRANCH}}{{SEP}}` 执行 `git init -b {{DEFAULT_BRANCH}}`，并生成 `.gitignore`。
- **子分支创建**：在 `{{DEFAULT_BRANCH}}{{SEP}}` 下执行 `git worktree add ../<分支名> -b <分支名>`，并补齐 `prompts/`、`tmp/`、`preview/`、`releases/`。
- **分支清理**：合并回 `{{DEFAULT_BRANCH}}` 且确认无需保留时，先确认该分支本地未跟踪目录（`releases/`、`tmp/` 等）无待留存文件，再执行 `git worktree remove ../<分支名>` 与 `git branch -d <分支名>`。
- **`.gitignore` 必含规则**：

```gitignore
tmp/
preview/
releases/
.env
*.local
```

  - **纳入 Git**：源码、单元测试、配置、`.md` 说明、`openspec/`、`prompts/` 中的文本素材。
  - **仅留本地**：上述忽略目录、敏感凭据（`.env`、API Key），以及 `prompts/` 中超大二进制素材/数据集（按需单条忽略）。

## 3. 版本号命名与递进（SemVer + 分支名）

1. **本地测试迭代（修订号递进）**：分支首版测试为 `<分支名>-v0.0.1`（如 `{{DEFAULT_BRANCH}}-v0.0.1`、`feat-ui-v0.0.1`）；继续修改依次 `+1`（`v0.0.2`、`v0.0.3`……）。
2. **用户确认“提交”（次版本号进位）**：**仅当用户明确说“提交/交付”时**，次版本号 `+1`、修订号归零（`<分支名>-v0.1.0`、`v0.2.0`……），**禁止未经用户确认提前打 `0.x.0` 标签**；后续测试继续递增修订号（`v0.1.1`……）。
3. **推送 GitHub 发布（主版本号 `v1.0.0`）**：
   - 仓库**默认创建/推送为{{GITHUB_DEFAULT_VISIBILITY}}**，是否变更可见性及发布正式版或测试版，**必须由用户明确决定**。
   - **正式版**：`v1.0.0`，推送至 GitHub 正式主分支 / Release。
   - **测试版（Preview）**：`v1.0.0`，推送至 GitHub 的 `preview` 分支。

## 4. 交付闭环与合规自检

用户明确确认“提交 / 交付版本”时，依次完成：
1. 若存在未归档的 `openspec/changes/<change-id>/`，先完成验收与归档（合并增量回 `openspec/specs/`），并刷新 `openspec/progress.html` 进度看板。
2. 按第 3 节规则进位版本，执行 `git commit` 并打标签（如 `git tag {{DEFAULT_BRANCH}}-v0.1.0`）。
3. 整理完整交付包（源码、`.md` 说明、运行文件及必要环境），压缩存入对应分支 `releases/`（如 `<项目名>-{{DEFAULT_BRANCH}}-v0.1.0.zip`），不覆盖旧版。
4. 运行合规自检脚本确认目录与 `.gitignore` 齐全：`node "<plugin>/skills/project-delivery/scripts/check-project.mjs" "<分支路径>"`。
5. 若用户同时要求推送 GitHub，按其指定的正式版或 `preview` 渠道推送 `v1.0.0`。

**操作底线**：小步提交、写清改动说明；禁止提交密钥/凭据；未经用户明确确认，不对已推送历史执行 `git reset --hard` 或 `git push --force`。
