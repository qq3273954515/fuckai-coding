# Code Review Kit (`code-review-kit`)

从 `ponytail` v5.3.3（MIT License, Dietrich Gebert）中独立提取并适配当前环境的**纯按需审查插件**。

- **零常驻规则（无 `rules/AGENTS.md`）**：平时不占每轮上下文 Token，也不与 `global-dev-standards` 产生规则重复或冲突。
- **三个按需命令（全部严格只读，不改代码）**：
  - `/code-review`：审查当前改动 / 最近一次提交 / PR，连带排查调用方与测试覆盖。
  - `/code-audit`：全仓深度体检（Bug、安全、并发负载、缺测、慢路径、冗余可删代码）。
  - `/tech-debt`：盘点代码与仓库文档中的 `shortcut:` 技术债标记及无触发条件腐烂风险。
- **环境适配**：优先配合 `agy-fast` 批量检索与并行 `read_file`；遵循前后端注释隔离（支持扫描文档中的前端技术债，同时检出前端源码违规注释）；默认跟随用户语言输出（中文大白话）；按需持久化报告时落入 `tmp/` 或规范目录，不污染项目根目录。
