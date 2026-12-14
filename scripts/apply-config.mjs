#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_FILES = [
  'rules/AGENTS.md',
  'skills/project-delivery/SKILL.md',
  'skills/project-delivery/scripts/check-project.mjs',
  'skills/openspec-workflow/SKILL.md',
  'skills/openspec-workflow/scripts/render-progress.mjs',
];

function normalizeRoot(input) {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) throw new Error('主目录不能为空，请通过 --root "<目录路径>" 指定。');
  return trimmed.replace(/[\\/]+$/, '');
}

function expandHome(p) {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(os.homedir(), p.slice(2));
  return p;
}

function detectSep(workspaceRoot) {
  return /^[A-Za-z]:/.test(workspaceRoot) || workspaceRoot.includes('\\') ? '\\' : '/';
}

function normalizeName(input, flagName, fallback) {
  const value = String(input ?? fallback).trim();
  if (!value || /[\\/\s]/.test(value)) {
    throw new Error(`${flagName} 不能包含斜杠或空格: ${value}`);
  }
  return value;
}

function formatVisibility(v) {
  const key = String(v ?? 'private').trim().toLowerCase();
  if (key === 'private') return '私密（Private）';
  if (key === 'public') return '公开（Public）';
  throw new Error(`不支持的 --visibility 值: ${v}（仅支持 private 或 public）`);
}

function parseCompanions(input) {
  const raw = String(input ?? 'none').trim().toLowerCase();
  if (!raw || raw === 'none') return [];
  return [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
}

function formatCompanionRule(companions) {
  const parts = [];
  if (companions.includes('code-review-kit')) {
    parts.push('深度审查/全仓审计/技术债盘点按需调用 `code-review-kit`（`/code-review`、`/code-audit`、`/tech-debt`，零常驻规则冲突）');
  } else if (companions.includes('ponytail')) {
    parts.push('深度审查/审计/技术债盘点可按需调用 `ponytail` 技能（核心极简编码规则已整合至本规范 §2，无需重复叠加常驻规则）');
  }
  if (companions.includes('agy-fast')) parts.push('工具调用按 `agy-fast` 批处理路由');
  if (companions.includes('sidecar-studio') || companions.includes('antigravity-sidecar-studio')) {
    parts.push('文档预览按 `antigravity-sidecar-studio` 附链接');
  }
  if (!parts.length) {
    return '优先选用当前平台最高效的批量读写与只读检索工具；核心极简编码原则已内置于本规范 §2。';
  }
  return `${parts.join('；')}。`;
}

function renderTemplate(content, vars) {
  let out = content;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{{${k}}}`).join(v);
  }
  const leftover = out.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (leftover) throw new Error(`存在未替换的占位符: ${leftover.join(', ')}`);
  return out;
}

function mergePluginsConfig(existing, pluginsParentDir) {
  const normalized = pluginsParentDir.replace(/\\/g, '/').replace(/\/+$/, '');
  const entries = Array.isArray(existing?.entries) ? [...existing.entries] : [];
  const exists = entries.some(
    (e) => typeof e?.path === 'string' && e.path.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase() === normalized.toLowerCase(),
  );
  if (!exists) entries.push({ path: normalized });
  return { ...(existing && typeof existing === 'object' ? existing : {}), entries };
}

function parseArgs(argv) {
  const opts = {
    root: null,
    visibility: 'private',
    branch: 'master',
    chatDir: 'chat',
    projectDir: 'project',
    companions: 'none',
    register: false,
    initDirs: true,
    dryRun: false,
    selfTest: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--root') opts.root = argv[++i];
    else if (arg.startsWith('--root=')) opts.root = arg.slice('--root='.length);
    else if (arg === '--visibility') opts.visibility = argv[++i];
    else if (arg.startsWith('--visibility=')) opts.visibility = arg.slice('--visibility='.length);
    else if (arg === '--branch') opts.branch = argv[++i];
    else if (arg.startsWith('--branch=')) opts.branch = arg.slice('--branch='.length);
    else if (arg === '--chat-dir') opts.chatDir = argv[++i];
    else if (arg.startsWith('--chat-dir=')) opts.chatDir = arg.slice('--chat-dir='.length);
    else if (arg === '--project-dir') opts.projectDir = argv[++i];
    else if (arg.startsWith('--project-dir=')) opts.projectDir = arg.slice('--project-dir='.length);
    else if (arg === '--companions') opts.companions = argv[++i];
    else if (arg.startsWith('--companions=')) opts.companions = arg.slice('--companions='.length);
    else if (arg === '--register') opts.register = true;
    else if (arg === '--no-init-dirs') opts.initDirs = false;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--self-test') opts.selfTest = true;
    else if (arg === '-h' || arg === '--help') {
      console.log(
        '用法: node scripts/apply-config.mjs --root "<自定义主目录>" [--visibility private|public] [--branch master|main] [--chat-dir chat] [--project-dir project] [--companions none|code-review-kit,agy-fast,sidecar-studio] [--register] [--no-init-dirs] [--dry-run] [--self-test]',
      );
      process.exit(0);
    } else {
      throw new Error(`未知参数: ${arg}`);
    }
  }
  return opts;
}

function runSelfTest() {
  assert.equal(normalizeRoot('E:\\MyAI\\'), 'E:\\MyAI');
  assert.equal(detectSep('E:\\MyAI'), '\\');
  assert.equal(detectSep('~/AI-Workspace'), '/');
  assert.equal(normalizeName('main', '--branch', 'master'), 'main');
  assert.throws(() => normalizeName('bad/name', '--branch', 'master'));
  assert.equal(formatVisibility('private'), '私密（Private）');
  assert.equal(formatVisibility('public'), '公开（Public）');
  assert.deepEqual(parseCompanions('ponytail, agy-fast, ponytail'), ['ponytail', 'agy-fast']);
  assert.deepEqual(parseCompanions('none'), []);
  assert.match(formatCompanionRule(['code-review-kit', 'agy-fast']), /code-review-kit.*agy-fast/);
  assert.match(formatCompanionRule(['ponytail', 'agy-fast']), /ponytail.*agy-fast/);
  assert.match(formatCompanionRule([]), /内置于本规范/);
  const rendered = renderTemplate('路径 {{WORKSPACE_ROOT}}{{SEP}}{{CHAT_DIR}}{{SEP}}，分支 {{DEFAULT_BRANCH}}，默认{{GITHUB_DEFAULT_VISIBILITY}}', {
    WORKSPACE_ROOT: '~/AI-Workspace',
    SEP: '/',
    CHAT_DIR: 'notes',
    DEFAULT_BRANCH: 'main',
    GITHUB_DEFAULT_VISIBILITY: '私密（Private）',
  });
  assert.equal(rendered, '路径 ~/AI-Workspace/notes/，分支 main，默认私密（Private）');
  assert.throws(() => renderTemplate('残留 {{UNKNOWN_KEY}}', {}));
  const merged1 = mergePluginsConfig({}, 'E:\\MyAI\\plugins');
  const merged2 = mergePluginsConfig(merged1, 'e:/myai/plugins/');
  assert.equal(merged2.entries.length, 1);
  console.log('self-test passed');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) return runSelfTest();

  const workspaceRoot = normalizeRoot(opts.root);
  const sep = detectSep(workspaceRoot);
  const chatDir = normalizeName(opts.chatDir, '--chat-dir', 'chat');
  const projectDir = normalizeName(opts.projectDir, '--project-dir', 'project');
  const defaultBranch = normalizeName(opts.branch, '--branch', 'master');
  const visibilityLabel = formatVisibility(opts.visibility);
  const companions = parseCompanions(opts.companions);
  const vars = {
    WORKSPACE_ROOT: workspaceRoot,
    SEP: sep,
    CHAT_DIR: chatDir,
    PROJECT_DIR: projectDir,
    DEFAULT_BRANCH: defaultBranch,
    GITHUB_DEFAULT_VISIBILITY: visibilityLabel,
    COMPANION_RULE: formatCompanionRule(companions),
  };

  for (const rel of TEMPLATE_FILES) {
    const src = path.join(PLUGIN_DIR, 'templates', rel);
    const dst = path.join(PLUGIN_DIR, rel);
    const rendered = renderTemplate(fs.readFileSync(src, 'utf8'), vars);
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, rendered, 'utf8');
    }
    console.log(`${opts.dryRun ? '[dry-run] ' : ''}generated ${rel}`);
  }

  const configPath = path.join(PLUGIN_DIR, 'config.json');
  const configData = {
    workspaceRoot,
    chatDir,
    projectDir,
    defaultBranch,
    githubDefaultVisibility: opts.visibility.toLowerCase(),
    companions,
  };
  if (!opts.dryRun) fs.writeFileSync(configPath, JSON.stringify(configData, null, 2) + '\n', 'utf8');
  console.log(`${opts.dryRun ? '[dry-run] ' : ''}wrote config.json (${workspaceRoot})`);

  if (opts.initDirs) {
    const resolvedRoot = expandHome(workspaceRoot);
    for (const sub of [chatDir, projectDir]) {
      const dir = path.join(resolvedRoot, sub);
      if (!fs.existsSync(dir)) {
        if (!opts.dryRun) fs.mkdirSync(dir, { recursive: true });
        console.log(`${opts.dryRun ? '[dry-run] ' : ''}created ${dir}`);
      }
    }
  }

  if (opts.register) {
    const pluginsJsonPath = path.join(os.homedir(), '.gemini', 'config', 'plugins.json');
    const pluginsParentDir = path.dirname(PLUGIN_DIR);
    let existing = {};
    if (fs.existsSync(pluginsJsonPath)) {
      existing = JSON.parse(fs.readFileSync(pluginsJsonPath, 'utf8'));
    }
    const next = mergePluginsConfig(existing, pluginsParentDir);
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(pluginsJsonPath), { recursive: true });
      fs.writeFileSync(pluginsJsonPath, JSON.stringify(next) + '\n', 'utf8');
    }
    console.log(`${opts.dryRun ? '[dry-run] ' : ''}registered ${pluginsParentDir} in ${pluginsJsonPath}`);
  }
}

try {
  main();
} catch (err) {
  console.error(`apply-config failed: ${err.message}`);
  process.exit(1);
}
