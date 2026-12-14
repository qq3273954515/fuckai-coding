#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readSafe(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function extractTitle(md, fallback) {
  const m = md.match(/^#\s+(.+)$/m);
  return m ? m[1].replace(/^(Proposal|Tasks|Spec)\s*[:：]\s*/i, '').trim() : fallback;
}

function extractSummary(md) {
  const lines = md.split(/\r?\n/);
  const picked = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('---')) continue;
    picked.push(line.replace(/^[-*]\s+/, ''));
    if (picked.length >= 2) break;
  }
  return picked.join(' ').slice(0, 180);
}

function parseTasks(md) {
  const items = [];
  for (const raw of md.split(/\r?\n/)) {
    const m = raw.match(/^\s*[-*]\s+\[([ xX~-])\]\s+(.+)$/);
    if (!m) continue;
    const mark = m[1].toLowerCase();
    const text = m[2].trim();
    const st = mark === 'x' ? 'done' : mark === '~' ? 'part' : mark === '-' ? 'hold' : 'todo';
    items.push({ text, st });
  }
  return items;
}

function resolveChangeStatus(tasks, isArchived) {
  if (!tasks.length) return isArchived ? 'done' : 'todo';
  const done = tasks.filter((t) => t.st === 'done').length;
  const hold = tasks.filter((t) => t.st === 'hold').length;
  if (done === tasks.length) return 'done';
  if (hold === tasks.length) return 'hold';
  if (done > 0 || tasks.some((t) => t.st === 'part')) return 'part';
  return isArchived ? 'done' : 'todo';
}

function scanChangeDir(dirPath, isArchived) {
  const id = path.basename(dirPath);
  const proposalMd = readSafe(path.join(dirPath, 'proposal.md'));
  const tasksMd = readSafe(path.join(dirPath, 'tasks.md'));
  const tasks = parseTasks(tasksMd);
  const title = extractTitle(proposalMd || tasksMd, id);
  const summary = extractSummary(proposalMd);
  const st = resolveChangeStatus(tasks, isArchived);
  const doneCount = tasks.filter((t) => t.st === 'done').length;
  const dateMatch = id.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
  const shortCode = dateMatch ? dateMatch[1] : isArchived ? 'ARCHIVE' : 'ACTIVE';
  const items = tasks.length
    ? tasks.map((t, idx) => ({
        name: t.text.replace(/^\d+\.\s*/, ''),
        src: isArchived ? 'archive' : 'active',
        ref: `${shortCode} #${idx + 1}`,
        st: t.st,
        desc: idx === 0 && summary ? summary : `变更目录：\`${id}\``,
      }))
    : [
        {
          name: title,
          src: isArchived ? 'archive' : 'active',
          ref: shortCode,
          st,
          desc: summary || `变更目录：\`${id}\`（暂无 tasks.md 勾选明细）`,
        },
      ];
  return {
    id: `chg-${id.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
    code: isArchived ? 'ARCHIVED' : 'ACTIVE',
    title: `${title}${tasks.length ? `（${doneCount}/${tasks.length}）` : ''}`,
    stage: isArchived ? 'archive' : 'active',
    sortKey: id,
    items,
  };
}

function collectOpenSpec(projectDir) {
  const openspecDir = path.join(projectDir, 'openspec');
  if (!fs.existsSync(openspecDir)) {
    throw new Error(`未找到 openspec 目录: ${openspecDir}`);
  }

  const reqJsonPath = path.join(openspecDir, 'requirements.json');
  const categories = [];

  if (fs.existsSync(reqJsonPath)) {
    const custom = JSON.parse(fs.readFileSync(reqJsonPath, 'utf8'));
    if (Array.isArray(custom.categories)) {
      for (const cat of custom.categories) {
        categories.push({
          id: cat.id || `cat-${categories.length + 1}`,
          code: cat.code || 'REQ',
          title: cat.title || '需求清单',
          stage: 'spec',
          items: (cat.items || []).map((it) => ({
            name: it.name || '',
            src: it.src || 'spec',
            ref: it.ref || '需求清单',
            st: ['done', 'part', 'todo', 'hold'].includes(it.st) ? it.st : 'todo',
            desc: it.desc || '',
          })),
        });
      }
    }
  }

  const changesDir = path.join(openspecDir, 'changes');
  if (fs.existsSync(changesDir)) {
    const activeDirs = fs
      .readdirSync(changesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== 'archive')
      .map((d) => path.join(changesDir, d.name))
      .sort();
    for (const d of activeDirs) categories.push(scanChangeDir(d, false));

    const archiveDir = path.join(changesDir, 'archive');
    if (fs.existsSync(archiveDir)) {
      const archivedDirs = fs
        .readdirSync(archiveDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(archiveDir, d.name))
        .sort()
        .reverse();
      for (const d of archivedDirs) categories.push(scanChangeDir(d, true));
    }
  }

  const specsDir = path.join(openspecDir, 'specs');
  if (fs.existsSync(specsDir)) {
    const specFiles = fs
      .readdirSync(specsDir, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.endsWith('.md'))
      .map((f) => f.name)
      .sort();
    if (specFiles.length) {
      categories.push({
        id: 'openspec-specs',
        code: 'SPEC',
        title: '权威事实规范（openspec/specs）',
        stage: 'spec',
        items: specFiles.map((name) => {
          const md = readSafe(path.join(specsDir, name));
          return {
            name: extractTitle(md, name.replace(/\.md$/, '')),
            src: 'spec',
            ref: `specs/${name}`,
            st: 'done',
            desc: extractSummary(md) || `规范文档：\`openspec/specs/${name}\``,
          };
        }),
      });
    }
  }

  return categories;
}

function buildHtml({ projectName, branchName, updatedAt, categories }) {
  const safeJson = JSON.stringify(categories).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escHtml(projectName)} · OpenSpec 需求与实现进度</title>
<style>
  :root{
    --bg:#f6f8fb;--surface:#ffffff;--surface2:#f1f5f9;--border:#e2e8f0;--border2:#cbd5e1;
    --text:#0f172a;--muted:#475569;--dim:#64748b;--accent:#2563eb;--accent-bg:#eff6ff;
    --done:#15803d;--done-bg:#f0fdf4;--done-bd:#bbf7d0;
    --part:#b45309;--part-bg:#fffbeb;--part-bd:#fde68a;
    --todo:#b91c1c;--todo-bg:#fef2f2;--todo-bd:#fecaca;
    --hold:#475569;--hold-bg:#f1f5f9;--hold-bd:#cbd5e1;
    --active:#7c3aed;--active-bg:#f5f3ff;--spec:#1d4ed8;--spec-bg:#eff6ff;--archive:#0f766e;--archive-bg:#f0fdfa;
  }
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font-size:14.5px;line-height:1.68;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
  .wrap{max-width:1160px;margin:0 auto;padding:36px 24px 72px}
  header{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:26px 30px;margin-bottom:20px;box-shadow:0 1px 3px rgba(15,23,42,.04)}
  .eyebrow{font-size:12px;font-weight:600;letter-spacing:.08em;color:var(--accent);text-transform:uppercase;margin-bottom:8px}
  h1{margin:0 0 8px;font-size:25px;font-weight:700;letter-spacing:-.01em}
  .lede{margin:0;color:var(--muted);font-size:14px}
  .meta{display:flex;flex-wrap:wrap;gap:16px;margin-top:14px;font-size:12.5px;color:var(--dim)}
  .meta b{color:var(--text);font-weight:600}
  .stats{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:16px}
  .stat{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px 18px;cursor:pointer;transition:border-color .15s,transform .12s}
  .stat:hover{border-color:var(--border2);transform:translateY(-1px)}
  .stat.active{border-color:var(--accent);box-shadow:0 0 0 2px rgba(37,99,235,.12)}
  .stat .k{font-size:12px;color:var(--dim);margin-bottom:4px}
  .stat .v{font-size:28px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
  .stat .n{font-size:11.5px;color:var(--dim);margin-top:4px}
  .stat.s-done .v{color:var(--done)} .stat.s-part .v{color:var(--part)}
  .stat.s-todo .v{color:var(--todo)} .stat.s-hold .v{color:var(--hold)}
  .bar-wrap{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px 18px;margin-bottom:18px}
  .bar{height:10px;border-radius:999px;background:var(--surface2);overflow:hidden;display:flex}
  .bar i{display:block;height:100%}
  .bar-legend{display:flex;flex-wrap:wrap;gap:16px;margin-top:8px;font-size:12px;color:var(--muted)}
  .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
  .toolbar{position:sticky;top:0;z-index:10;background:rgba(246,248,251,.92);backdrop-filter:blur(8px);
    padding:12px 0;margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;border-bottom:1px solid var(--border)}
  .pills{display:flex;flex-wrap:wrap;gap:6px}
  .pill{border:1px solid var(--border2);background:var(--surface);color:var(--muted);border-radius:999px;
    padding:5px 12px;font-size:12.5px;cursor:pointer;font-family:inherit;transition:all .12s}
  .pill:hover{border-color:var(--accent);color:var(--accent)}
  .pill.active{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:500}
  .search{margin-left:auto;min-width:220px;flex:0 1 280px;padding:7px 12px;border:1px solid var(--border2);
    border-radius:999px;font-size:13px;background:var(--surface);color:var(--text);outline:none}
  .search:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(37,99,235,.1)}
  .nav-pills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px}
  .nav-pill{font-size:12px;color:var(--muted);text-decoration:none;background:var(--surface);border:1px solid var(--border);
    padding:4px 10px;border-radius:8px;transition:all .12s}
  .nav-pill:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-bg)}
  .cat{background:var(--surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;margin-bottom:18px;box-shadow:0 1px 2px rgba(15,23,42,.03)}
  .cat.hidden{display:none}
  .cat-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;background:var(--surface2);border-bottom:1px solid var(--border)}
  .cat-title{display:flex;align-items:center;gap:10px;margin:0;font-size:15.5px;font-weight:700}
  .rid{font-size:11px;font-weight:700;color:var(--accent);background:var(--accent-bg);border:1px solid #bfdbfe;border-radius:6px;padding:2px 8px;white-space:nowrap}
  .cat-tally{display:flex;gap:10px;font-size:12px;color:var(--dim);white-space:nowrap}
  .cat-tally b{font-weight:600}
  table{width:100%;border-collapse:collapse}
  th{text-align:left;font-size:12px;font-weight:600;color:var(--dim);padding:10px 16px;border-bottom:1px solid var(--border);background:#fafcff}
  td{padding:11px 16px;border-bottom:1px solid #f1f5f9;vertical-align:top}
  tr:last-child td{border-bottom:none}
  tr.hidden{display:none}
  tbody tr:hover td{background:#f8fafc}
  .fn{font-weight:600;color:var(--text)}
  .desc{color:var(--muted);font-size:13.5px}
  .desc code,.fn code{font-family:"SF Mono",Consolas,monospace;font-size:12px;background:var(--surface2);padding:1px 5px;border-radius:4px;color:#1e293b}
  .tag{display:inline-block;font-size:11.5px;padding:2px 8px;border-radius:6px;white-space:nowrap;font-weight:500}
  .tag-active{color:var(--active);background:var(--active-bg)}
  .tag-archive{color:var(--archive);background:var(--archive-bg)}
  .tag-spec,.tag-orig{color:var(--spec);background:var(--spec-bg)}
  .tag-iter{color:var(--active);background:var(--active-bg)}
  .st{display:inline-block;font-size:12px;padding:2px 9px;border-radius:999px;white-space:nowrap;font-weight:600;border:1px solid transparent}
  .st-done{color:var(--done);background:var(--done-bg);border-color:var(--done-bd)}
  .st-part{color:var(--part);background:var(--part-bg);border-color:var(--part-bd)}
  .st-todo{color:var(--todo);background:var(--todo-bg);border-color:var(--todo-bd)}
  .st-hold{color:var(--hold);background:var(--hold-bg);border-color:var(--hold-bd)}
  .empty{display:none;text-align:center;padding:40px 20px;color:var(--dim);background:var(--surface);border:1px dashed var(--border2);border-radius:14px}
  footer{margin-top:28px;font-size:12.5px;color:var(--dim)}
  @media (max-width:860px){
    .stats{grid-template-columns:repeat(2,1fr)}
    .wrap{padding:20px 14px 48px}
    .search{margin-left:0;flex:1 1 100%}
    th:nth-child(2),td:nth-child(2){display:none}
  }
  @media print{
    body{background:#fff}
    .toolbar,.nav-pills{display:none}
    .cat,header,.stat,.bar-wrap{box-shadow:none;break-inside:avoid}
    .wrap{max-width:100%;padding:0}
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">${escHtml(projectName)} · OpenSpec Progress</div>
    <h1>OpenSpec 需求清单与实现进度</h1>
    <p class="lede">自动汇总 <code>openspec/</code> 下的进行中变更、历史归档任务与权威规范，支持按状态、来源与关键词快速检索。</p>
    <div class="meta">
      <span>项目：<b>${escHtml(projectName)}</b></span>
      <span>分支：<b>${escHtml(branchName)}</b></span>
      <span>生成时间：<b>${escHtml(updatedAt)}</b></span>
    </div>
  </header>
  <div class="stats" id="stats">
    <div class="stat active" data-st="all"><div class="k">全部条目</div><div class="v" id="c-all">0</div><div class="n" id="c-cats">0 个分组</div></div>
    <div class="stat s-done" data-st="done"><div class="k">已实现</div><div class="v" id="c-done">0</div><div class="n">已完成并勾选</div></div>
    <div class="stat s-part" data-st="part"><div class="k">部分实现</div><div class="v" id="c-part">0</div><div class="n">推进中 / 有边界</div></div>
    <div class="stat s-todo" data-st="todo"><div class="k">未实现</div><div class="v" id="c-todo">0</div><div class="n">待实现 / 待排期</div></div>
    <div class="stat s-hold" data-st="hold"><div class="k">暂缓 / 不做</div><div class="v" id="c-hold">0</div><div class="n">明确延后项</div></div>
  </div>
  <div class="bar-wrap"><div class="bar" id="bar"></div><div class="bar-legend" id="bar-legend"></div></div>
  <div class="toolbar">
    <div class="pills" id="status-pills">
      <button class="pill active" data-st="all">全部状态</button>
      <button class="pill" data-st="done">已实现</button>
      <button class="pill" data-st="part">部分实现</button>
      <button class="pill" data-st="todo">未实现</button>
      <button class="pill" data-st="hold">暂缓/不做</button>
    </div>
    <div class="pills" id="src-pills">
      <button class="pill active" data-src="all">全部阶段</button>
      <button class="pill" data-src="active">进行中变更</button>
      <button class="pill" data-src="archive">已归档变更</button>
      <button class="pill" data-src="spec">权威规范</button>
    </div>
    <input class="search" id="search" type="search" placeholder="搜索需求、任务、编号或关键词...">
  </div>
  <nav class="nav-pills" id="nav-pills"></nav>
  <main id="content"></main>
  <div class="empty" id="empty">没有匹配当前筛选条件的条目。</div>
  <footer>由 <code>openspec-workflow/scripts/render-progress.mjs</code> 自动生成，可直接双击离线查看或打印导出 PDF。</footer>
</div>
<script>
const CATEGORIES = ${safeJson};
const ST_LABEL = { done: '已实现', part: '部分实现', todo: '未实现', hold: '暂缓/不做' };
const ST_COLOR = { done: '#16a34a', part: '#d97706', todo: '#dc2626', hold: '#94a3b8' };
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt = s => esc(s).replace(/\`([^\`]+)\`/g,'<code>$1</code>');
let curSt = 'all', curSrc = 'all', curQ = '';
const counts = { all: 0, done: 0, part: 0, todo: 0, hold: 0 };
const navEl = document.getElementById('nav-pills');
const mainEl = document.getElementById('content');
document.getElementById('c-cats').textContent = CATEGORIES.length + ' 个分组';
CATEGORIES.forEach(cat => {
  const link = document.createElement('a');
  link.className = 'nav-pill';
  link.href = '#' + cat.id;
  link.textContent = cat.title.slice(0, 24);
  navEl.appendChild(link);
  const sec = document.createElement('section');
  sec.className = 'cat';
  sec.id = cat.id;
  const ct = { done: 0, part: 0, todo: 0, hold: 0 };
  cat.items.forEach(it => { counts.all++; counts[it.st]++; ct[it.st]++; });
  const tally = [];
  if (ct.done) tally.push('<span style="color:var(--done)">已实现 <b>' + ct.done + '</b></span>');
  if (ct.part) tally.push('<span style="color:var(--part)">部分 <b>' + ct.part + '</b></span>');
  if (ct.todo) tally.push('<span style="color:var(--todo)">未实现 <b>' + ct.todo + '</b></span>');
  if (ct.hold) tally.push('<span style="color:var(--hold)">暂缓 <b>' + ct.hold + '</b></span>');
  sec.innerHTML = '<div class="cat-head"><h2 class="cat-title"><span class="rid">' + esc(cat.code) + '</span>' + esc(cat.title) + '</h2><div class="cat-tally">' + tally.join('') + '</div></div><table><thead><tr><th style="width:34%">需求 / 任务项</th><th style="width:15%">来源 / 编号</th><th>说明</th><th style="width:104px">当前状态</th></tr></thead><tbody></tbody></table>';
  const tbody = sec.querySelector('tbody');
  cat.items.forEach(it => {
    const tr = document.createElement('tr');
    tr.dataset.st = it.st;
    tr.dataset.src = it.src;
    tr.dataset.text = (it.name + ' ' + it.ref + ' ' + it.desc).toLowerCase();
    tr.innerHTML = '<td class="fn">' + fmt(it.name) + '</td><td><span class="tag tag-' + esc(it.src) + '">' + esc(it.ref) + '</span></td><td class="desc">' + fmt(it.desc) + '</td><td><span class="st st-' + esc(it.st) + '">' + ST_LABEL[it.st] + '</span></td>';
    tbody.appendChild(tr);
  });
  mainEl.appendChild(sec);
});
['all', 'done', 'part', 'todo', 'hold'].forEach(k => { document.getElementById('c-' + k).textContent = counts[k]; });
const barEl = document.getElementById('bar');
const legEl = document.getElementById('bar-legend');
if (counts.all > 0) {
  ['done', 'part', 'todo', 'hold'].forEach(k => {
    const pct = (counts[k] / counts.all * 100).toFixed(1);
    barEl.innerHTML += '<i style="width:' + pct + '%;background:' + ST_COLOR[k] + '"></i>';
    legEl.innerHTML += '<span><i class="dot" style="background:' + ST_COLOR[k] + '"></i>' + ST_LABEL[k] + ' ' + counts[k] + ' 项（' + pct + '%）</span>';
  });
}
function applyFilter() {
  let visible = 0;
  document.querySelectorAll('.cat').forEach(sec => {
    let secVis = 0;
    sec.querySelectorAll('tbody tr').forEach(tr => {
      const ok = (curSt === 'all' || tr.dataset.st === curSt) && (curSrc === 'all' || tr.dataset.src === curSrc) && (!curQ || tr.dataset.text.includes(curQ));
      tr.classList.toggle('hidden', !ok);
      if (ok) { secVis++; visible++; }
    });
    sec.classList.toggle('hidden', secVis === 0);
  });
  document.getElementById('empty').style.display = visible ? 'none' : 'block';
}
document.querySelectorAll('#status-pills .pill, #stats .stat').forEach(el => {
  el.addEventListener('click', () => {
    curSt = el.dataset.st;
    document.querySelectorAll('#status-pills .pill, #stats .stat').forEach(x => x.classList.toggle('active', x.dataset.st === curSt));
    applyFilter();
  });
});
document.querySelectorAll('#src-pills .pill').forEach(el => {
  el.addEventListener('click', () => {
    curSrc = el.dataset.src;
    document.querySelectorAll('#src-pills .pill').forEach(x => x.classList.toggle('active', x.dataset.src === curSrc));
    applyFilter();
  });
});
document.getElementById('search').addEventListener('input', e => { curQ = e.target.value.trim().toLowerCase(); applyFilter(); });
</script>
</body>
</html>
`;
}

function runSelfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-progress-'));
  try {
    fs.mkdirSync(path.join(tmp, 'openspec', 'changes', 'feat-demo'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'openspec', 'changes', 'archive', '2026-12-14-init'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'openspec', 'specs'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'openspec', 'changes', 'feat-demo', 'proposal.md'), '# Proposal: 演示特性\n实现进度可视化。', 'utf8');
    fs.writeFileSync(path.join(tmp, 'openspec', 'changes', 'feat-demo', 'tasks.md'), '- [x] 完成解析\n- [ ] 完成导出\n- [~] 样式微调\n- [-] 暂缓功能', 'utf8');
    fs.writeFileSync(path.join(tmp, 'openspec', 'changes', 'archive', '2026-12-14-init', 'tasks.md'), '- [x] 初始化仓库', 'utf8');
    fs.writeFileSync(path.join(tmp, 'openspec', 'specs', 'core.md'), '# 核心规范\n基础能力说明。', 'utf8');
    const cats = collectOpenSpec(tmp);
    assert.equal(cats.length, 3);
    assert.equal(cats[0].items.length, 4);
    assert.deepEqual(cats[0].items.map((i) => i.st), ['done', 'todo', 'part', 'hold']);
    const html = buildHtml({ projectName: 'demo', branchName: 'master', updatedAt: '2026-12-14', categories: cats });
    assert.match(html, /OpenSpec 需求清单与实现进度/);
    assert.match(html, /完成解析/);
    console.log('render-progress self-test passed');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) return runSelfTest();
  if (args.includes('-h') || args.includes('--help')) {
    console.log('用法: node render-progress.mjs "<项目分支路径>" [--out "<输出html路径>"] [--self-test]');
    process.exit(0);
  }
  let targetDir = process.cwd();
  let outPath = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') outPath = args[++i];
    else if (args[i].startsWith('--out=')) outPath = args[i].slice('--out='.length);
    else targetDir = args[i];
  }
  const absDir = path.resolve(targetDir);
  const categories = collectOpenSpec(absDir);
  const branchName = path.basename(absDir);
  const projectName = path.basename(path.dirname(absDir));
  const updatedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const html = buildHtml({ projectName, branchName, updatedAt, categories });
  const finalOut = path.resolve(outPath || path.join(absDir, 'openspec', 'progress.html'));
  fs.mkdirSync(path.dirname(finalOut), { recursive: true });
  fs.writeFileSync(finalOut, html, 'utf8');
  const total = categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`generated ${finalOut} (${categories.length} groups, ${total} items)`);
}

try {
  main();
} catch (err) {
  console.error(`render-progress failed: ${err.message}`);
  process.exit(1);
}
