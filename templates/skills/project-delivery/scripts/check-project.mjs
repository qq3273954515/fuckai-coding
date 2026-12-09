#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.argv[2] || process.cwd());
const requiredDirs = ['prompts', 'tmp', 'preview', 'releases'];
const requiredIgnores = ['tmp/', 'preview/', 'releases/', '.env', '*.local'];

const errors = [];
const warnings = [];

if (!fs.existsSync(targetDir)) {
  console.error(`目录不存在: ${targetDir}`);
  process.exit(1);
}

for (const d of requiredDirs) {
  if (!fs.existsSync(path.join(targetDir, d))) {
    errors.push(`缺少规范目录: ${d}/`);
  }
}

const gitignorePath = path.join(targetDir, '.gitignore');
if (!fs.existsSync(gitignorePath)) {
  errors.push('缺少 .gitignore');
} else {
  const lines = new Set(fs.readFileSync(gitignorePath, 'utf8').split(/\r?\n/).map((l) => l.trim()));
  for (const rule of requiredIgnores) {
    if (!lines.has(rule)) errors.push(`.gitignore 缺少规则: ${rule}`);
  }
}

const previewDir = path.join(targetDir, 'preview');
if (fs.existsSync(previewDir) && fs.readdirSync(previewDir).length === 0) {
  warnings.push('preview/ 当前为空（如项目有构建产物，请同步最新测试版至 preview/）');
}

for (const redundant of ['dist', 'build']) {
  if (fs.existsSync(path.join(targetDir, redundant))) {
    warnings.push(`根目录存在冗余构建目录 ${redundant}/，建议让构建脚本直接输出到 preview/`);
  }
}

for (const legacy of ['process', 'TEST', 'RESULT']) {
  if (fs.existsSync(path.join(targetDir, legacy))) {
    warnings.push(`检测到旧版目录 ${legacy}/，建议清理以保持方案 B 一致`);
  }
}

if (errors.length) {
  console.error(`[FAIL] ${targetDir}`);
  for (const e of errors) console.error(`  - ${e}`);
  for (const w of warnings) console.warn(`  ! ${w}`);
  process.exit(1);
}

console.log(`[PASS] ${targetDir}`);
for (const w of warnings) console.warn(`  ! ${w}`);
