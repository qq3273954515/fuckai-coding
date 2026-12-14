---
name: openspec-workflow
description: >-
  当在 {{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}} 下进行非平凡变更（新功能、跨模块改造、接口/架构调整、多步骤复杂需求）需要拆解方案、编写 openspec 增量规范或验收归档 openspec/changes 时，使用本技能。单文件小修、文案微调、明确单点 Bug、只读审查及非项目对话不使用本技能。
---

# 复杂需求拆解与 OpenSpec 规范驱动开发

参考 `https://github.com/Fission-AI/OpenSpec`，用轻量、可版本化的 Markdown 增量规范对齐意图，配合分步实现避免架构漂移与大面积返工。

## 1. 适用边界

- **启用**：`{{WORKSPACE_ROOT}}{{SEP}}{{PROJECT_DIR}}{{SEP}}` 下满足以下任一条件的**非平凡变更**：① 跨 ≥2 个模块改造；② 改动对外接口或数据结构；③ ≥3 步的架构/多路径复杂需求。
- **豁免**：单文件小修、配置/文案微调、明确的单点 Bug 修复、纯只读审查/问答，以及 `{{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}` 非项目对话——直接按最小完整改动一次完成。

## 2. 复杂需求拆解与分步推进

1. **先拆解再编码**：面对复杂需求不直接写大段代码；先分析核心目标，拆解为清晰阶段/子任务，给出简洁实现方案（含关键取舍与疑问）供用户确认。
2. **分步验证**：方案确认后按顺序逐阶段编码与验证，每步交付可检查的小里程碑并同步下一步计划。

## 3. 目录结构（纳入 Git 追踪）

位于项目分支根目录 `openspec/`（区分于 `prompts/`：后者存用户原始素材与数据，前者存随代码演进的工程规范）：

- `openspec/specs/`：系统当前权威事实规范（source of truth）。
- `openspec/changes/<change-id>/`：本次变更的增量目录（保持轻量，拒绝冗长 PRD）：
  - `proposal.md`：变更目的、范围与非目标。
  - `specs/`：增量行为规范（仅列 `ADDED` / `MODIFIED` / `REMOVED`）。
  - `tasks.md`：可执行步骤清单。
  - `design.md`（可选）：仅在涉及复杂技术方案或架构权衡时编写。

## 4. 执行闭环（Propose → Apply → Verify & Archive）

1. **Propose**：创建 `openspec/changes/<change-id>/`，补全 `proposal.md`、`specs/` 与 `tasks.md`，与用户对齐方案。
2. **Apply**：严格按规范边界与最小改动原则逐阶段实现，完成一项勾选一项 `tasks.md`。
3. **Verify & Archive**：校验代码与规范一致后，将变更目录移入 `openspec/changes/archive/YYYY-MM-DD-<change-id>/`，并将增量规范合并回 `openspec/specs/`。
