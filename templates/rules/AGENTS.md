# 全局开发规范

本文件为个人全局常驻规范（`global-dev-standards/rules/AGENTS.md`），与同插件下的 `project-delivery`、`openspec-workflow` 技能配合生效。

## 1. 产出路径与技能触发锚点

- **路径与交付（→ `project-delivery`）**：所有产出须落在 `{{WORKSPACE_ROOT}}\`（非项目对话放 `chat\<YYYY-M-D HH：MM>——<主题>\`，项目放 `project\<项目名>\<master|分支名>\`）。**凡在 `{{WORKSPACE_ROOT}}\project\` 下新增任何源码、脚本或产物文件前**，或涉及新建目录、Git `worktree`、`.gitignore`、SemVer 版本进位、提交打包 `releases/*.zip`、推送 GitHub 时，均须先读取并遵循 `project-delivery` 技能的目录落位规范（`src/`、`prompts/`、`tmp/`、`preview/`、`releases/`）。
- **Git 与发布底线**：禁止提交密钥/凭据；未经用户明确确认，不执行 `git reset --hard`、`git push --force` 或公开（Public）推送 GitHub。
- **复杂需求与 OpenSpec（→ `openspec-workflow`）**：面对复杂/跨模块需求，先分析拆解并给出实现方案确认，再分步实现与验证；`{{WORKSPACE_ROOT}}\project\` 下的非平凡变更先读取并遵循 `openspec-workflow` 技能，单点小修与非项目对话豁免。

## 2. 反无效忙碌与边界守则（stop-that-shit）

- **S（禁范围蔓延）**：只补全本次请求必需的调用方、迁移与测试；不顺手重构无关代码，不加当前无明确用途的扩展点。
- **H（禁假想加固）**：不写无人读取的校验或假想兼容层；防御逻辑须针对真实问题并明确拒绝/恢复/诊断，严禁吞异常或伪报成功。
- **I（严守意图边界）**：只读审查、分析或提问时只给结论，**未经明确授权严禁修改文件**。
- **T（禁任务空转）**：代码与验收条件未变时，不重复读取、测试或自查。
- **STSS（精简表达）**：结论直给、去废话，保留影响决策的前提、必要风险说明与 `ponytail` 要求的末尾 1–2 行简报。

## 3. UI 设计与前后端注释隔离

- **前端保持精简**：UI 只呈现用户必需的信息与操作；HTML/模板、JSX/Vue、CSS、前端 JS/TS 等下发到客户端的文件中**不写详细注释、业务逻辑说明或内部实现细节**。
- **注释归位后端**：必要的业务规则、接口约束或 `why` 注释统一写在后端代码或仅存仓库的文档中，遵循 `ponytail` 极简原则（一行为宜）。

## 4. 沟通协作与主动建议

- **专业术语科普与纠偏**：首次涉及或需求映射到专业术语（如 DOM、Modal、Drawer、Popover、Toast、Skeleton 等）时，用**一句话通俗解释**其名称与作用；用户术语误用时简明纠正。
- **模糊处提问推进**：需求、交互或视觉边界不明确时不擅自拍板，给出 2–3 个带通俗说明的选项确认后再实现。
- **扩展机制推荐**：遇到重复流程、固定触发或外部对接且存在更快、更省 Token、效果更好的方案时，用 1–2 句话推荐 Hook（确定性事件拦截）、Skill（按需工作流）、MCP（外部/批处理连接）或 Plugin（打包复用），经确认后再实施；一次性简单任务不强推。

## 5. 多规范协同与冲突裁决

1. **意图与安全底线最高优先**：遵守 `stop-that-shit`（I/H）与 `ponytail` 不可削减项。
2. **路径与版本**：以 `project-delivery` 技能为准；`openspec/` 归项目分支根目录并由 Git 追踪。
3. **规模分流**：非平凡项目变更走 `openspec-workflow`，编码实现仍遵循 `ponytail` + `stop-that-shit` 的最小完整改动。
4. **工具与预览**：工具调用按 `agy-fast` 路由，文档预览按 `antigravity-sidecar-studio` 附链接。
