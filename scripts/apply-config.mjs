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
];

function normalizeRoot(input) {
  const trimmed = String(input ?? '').trim();
  if (!trimmed) throw new Error('主目录不能为空，请通过 --root "<目录路径>" 指定。');
  return trimmed.replace(/[\\/]+$/, '');
}

function formatVisibility(v) {
  const key = String(v ?? 'private').trim().toLowerCase();
  if (key === 'private') return '私密（Private）';
  if (key === 'public') return '公开（Public）';
  throw new Error(`不支持的 --visibility 值: ${v}（仅支持 private 或 public）`);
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
  const opts = { root: null, visibility: 'private', register: false, initDirs: true, dryRun: false, selfTest: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--root') opts.root = argv[++i];
    else if (arg.startsWith('--root=')) opts.root = arg.slice('--root='.length);
    else if (arg === '--visibility') opts.visibility = argv[++i];
    else if (arg.startsWith('--visibility=')) opts.visibility = arg.slice('--visibility='.length);
    else if (arg === '--register') opts.register = true;
    else if (arg === '--no-init-dirs') opts.initDirs = false;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--self-test') opts.selfTest = true;
    else if (arg === '-h' || arg === '--help') {
      console.log('用法: node scripts/apply-config.mjs --root "<自定义主目录>" [--visibility private|public] [--register] [--no-init-dirs] [--dry-run] [--self-test]');
      process.exit(0);
    } else {
      throw new Error(`未知参数: ${arg}`);
    }
  }
  return opts;
}

function runSelfTest() {
  assert.equal(normalizeRoot('E:\\MyAI\\'), 'E:\\MyAI');
  assert.equal(formatVisibility('private'), '私密（Private）');
  assert.equal(formatVisibility('public'), '公开（Public）');
  const rendered = renderTemplate('路径 {{WORKSPACE_ROOT}}\\chat\\，默认{{GITHUB_DEFAULT_VISIBILITY}}', {
    WORKSPACE_ROOT: 'E:\\MyAI',
    GITHUB_DEFAULT_VISIBILITY: '私密（Private）',
  });
  assert.equal(rendered, '路径 E:\\MyAI\\chat\\，默认私密（Private）');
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
  const visibilityLabel = formatVisibility(opts.visibility);
  const vars = {
    WORKSPACE_ROOT: workspaceRoot,
    GITHUB_DEFAULT_VISIBILITY: visibilityLabel,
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
  const configData = { workspaceRoot, githubDefaultVisibility: opts.visibility.toLowerCase() };
  if (!opts.dryRun) fs.writeFileSync(configPath, JSON.stringify(configData, null, 2) + '\n', 'utf8');
  console.log(`${opts.dryRun ? '[dry-run] ' : ''}wrote config.json (${workspaceRoot})`);

  if (opts.initDirs) {
    for (const sub of ['chat', 'project']) {
      const dir = path.join(workspaceRoot, sub);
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
