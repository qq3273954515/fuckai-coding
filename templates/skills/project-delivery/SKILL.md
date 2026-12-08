---
name: project-delivery
description: >-
  当用户要求存放对话或项目产出到 {{WORKSPACE_ROOT}}、创建 chat 主题目录、初始化新项目或 git worktree 分支、配置 .gitignore、推进 SemVer 版本号、提交/打包交付版本（RESULT/*.zip + git tag）或推送 GitHub 发布时，使用本技能。
---

# 项目路径、Git 工作流与交付规范

所有最终产出、过程临时文件、`.md` 说明、记忆（memory）文件均须存放在 `{{WORKSPACE_ROOT}}\` 对应子路径下，不得散落在其他目录。

## 1. 产出目录规范

### 1.1 非项目聊天式对话（`{{WORKSPACE_ROOT}}\chat\`）

`{{WORKSPACE_ROOT}}\chat\` 不使用 Git，全部产出统一存放在：

```text
{{WORKSPACE_ROOT}}\chat\<YYYY-M-D HH：MM>——<主题>\
```

- 按当前聊天时间与内容自动命名（如 `{{WORKSPACE_ROOT}}\chat\2026-12-8 18：00——themeA`）。
- 时间冒号**必须使用全角冒号 `：`**（兼容 Windows 路径限制），日期时间与主题之间用双破折号 `——` 连接。

### 1.2 项目式对话（`{{WORKSPACE_ROOT}}\project\`）

按“项目 → 分支 → 文件类别”三级结构存放：

```text
{{WORKSPACE_ROOT}}\project\<项目名>\
├── master\                        # 主分支（项目主线、整体目标、项目级规范）
│   ├── process\
│   │   ├── prompt file\           # 提示词记忆、需求/目标记忆、用户上传素材与数据文件
│   │   └── temporary file\        # 过程临时文件（测试脚本、尝试方案产出等）
│   ├── RESULT\                    # 历史交付版本归档（.zip，不覆盖旧版）
│   └── TEST\                      # 当前最新可运行测试版及必要运行环境
└── <分支名>\                       # 子分支（如 git1），目录结构与 master 相同
```

- **`RESULT\`**：仅在用户明确确认“可以提交代码/交付版本”时触发打包；文件名带版本号或时间戳，保留所有历史版本。
- **`TEST\`**：开发迭代时将最新可运行产物更新至此目录，供用户直接测试。

## 2. Git 工作流与 `.gitignore`

仅适用于 `{{WORKSPACE_ROOT}}\project\<项目名>\` 下的项目：

- **主分支初始化**：在 `{{WORKSPACE_ROOT}}\project\<项目名>\master\` 执行 `git init -b master`，并生成 `.gitignore`。
- **子分支创建**：在 `master\` 下执行 `git worktree add ../<分支名> -b <分支名>`，生成并列独立分支目录，共享同一套 Git 历史。
- **分支清理**：合并回 `master` 且确认无需保留时，先确认该分支本地未跟踪目录（`RESULT\`、`process\` 等）无待留存文件，再执行 `git worktree remove ../<分支名>` 与 `git branch -d <分支名>`。
- **`.gitignore` 必含规则**：

```gitignore
process/temporary file/
TEST/
RESULT/
.env
*.local
```

  - **纳入 Git**：源码、配置、项目规范、`.md` 说明、`openspec/`、`process/prompt file/` 中的文本提示词与需求文档。
  - **仅留本地**：上述忽略目录、敏感凭据（`.env`、API Key），以及 `process/prompt file/` 中超大二进制素材/数据集（按需单条忽略）。

## 3. 版本号命名与递进（SemVer + 分支名）

1. **本地测试迭代（修订号递进）**：分支首版测试为 `<分支名>-v0.0.1`（如 `master-v0.0.1`、`git1-v0.0.1`）；继续修改依次 `+1`（`v0.0.2`、`v0.0.3`……）。
2. **用户确认“提交”（次版本号进位）**：仅当用户明确说“**提交**”时，次版本号 `+1`、修订号归零（`<分支名>-v0.1.0`、`v0.2.0`……）；后续在其上测试继续递增修订号（`v0.1.1`……）。
3. **推送 GitHub 发布（主版本号 `v1.0.0`）**：
   - 仓库**默认创建/推送为{{GITHUB_DEFAULT_VISIBILITY}}**，是否变更可见性及发布正式版或测试版，**必须由用户明确决定**。
   - **正式版**：`v1.0.0`，推送至 GitHub 正式主分支 / Release。
   - **测试版（Preview）**：`v1.0.0`，推送至 GitHub 的 `preview` 分支。

## 4. 交付闭环与底线

用户明确确认“提交 / 交付版本”时，依次完成：
1. 若存在未归档的 `openspec/changes/<change-id>/`，先完成验收与归档（合并增量回 `openspec/specs/`）。
2. 按第 3 节规则进位版本，执行 `git commit` 并打标签（如 `git tag master-v0.1.0`）。
3. 整理完整交付包（源码、`.md` 说明、运行文件及必要环境），压缩存入对应分支 `RESULT\`（如 `<项目名>-master-v0.1.0.zip`），不覆盖旧版。
4. 若用户同时要求推送 GitHub，按其指定的正式版或 `preview` 渠道推送 `v1.0.0`。

**操作底线**：小步提交、写清改动说明；禁止提交密钥/凭据；未经用户明确确认，不对已推送历史执行 `git reset --hard` 或 `git push --force`。
