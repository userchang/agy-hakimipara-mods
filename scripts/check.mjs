#!/usr/bin/env node
/**
 * 独立 mod 仓库 PR 静态检查器 (scripts/check.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  CONSOLE_MODULES,
  EXTENSION_CAPABILITIES,
  isKnownConsoleModule,
  normalizeExtensionModule,
} from '../lib/modules-spec.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ID_RE = /^[a-z][a-z0-9-]{1,39}$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SKIP_DIRS = new Set(['node_modules', '.git', '.hakimi-cache', '.trash']);

const CAPABILITY_RULES = [
  { cap: 'network', patterns: [/\bfetch\s*\(/, /['"](?:node:)?https?['"]/, /['"](?:node:)?net['"]/], hint: '检测到网络请求 API' },
  { cap: 'filesystem', patterns: [/['"](?:node:)?fs(?:\/promises)?['"]/], hint: '检测到文件系统 API' },
  { cap: 'process', patterns: [/['"](?:node:)?child_process['"]/], hint: '检测到子进程 API' },
  { cap: 'dynamic-code', patterns: [/\beval\s*\(/, /\bnew\s+Function\b/, /['"](?:node:)?vm['"]/], hint: '检测到动态执行 API' },
];

function collectCodeFiles(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) collectCodeFiles(full, out);
    else if (ent.isFile() && /\.(?:mjs|js)$/i.test(ent.name)) out.push(full);
  }
  return out;
}

export async function checkExtensionDir(extDir) {
  const dirName = path.basename(extDir);
  const errors = [];
  const warnings = [];

  for (const reqFile of ['extension.json', 'README.md', 'LICENSE']) {
    if (!fs.existsSync(path.join(extDir, reqFile))) errors.push(`缺少必填文件：${reqFile}`);
  }
  const entryName = fs.existsSync(path.join(extDir, 'index.mjs'))
    ? 'index.mjs'
    : (fs.existsSync(path.join(extDir, 'index.js')) ? 'index.js' : '');
  if (!entryName) errors.push('缺少入口文件：index.mjs 或 index.js');

  let manifest = null;
  const manifestPath = path.join(extDir, 'extension.json');
  if (fs.existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
    } catch (err) {
      errors.push(`extension.json 解析失败：${err?.message || err}`);
    }
  }

  let modNorm = normalizeExtensionModule('');
  const declaredCaps = [];

  if (manifest && typeof manifest === 'object') {
    if (!ID_RE.test(String(manifest.id || ''))) {
      errors.push(`extension.json id 无效：${manifest.id}`);
    } else if (manifest.id !== dirName) {
      errors.push(`extension.json id (${manifest.id}) 必须与文件夹名 (${dirName}) 一致`);
    }
    if (!String(manifest.name || '').trim()) errors.push('extension.json 缺少 name');
    if (!SEMVER_RE.test(String(manifest.version || ''))) errors.push(`extension.json version 须为 x.y.z：${manifest.version}`);
    if (!String(manifest.description || '').trim()) errors.push('extension.json 缺少 description');
    if (!String(manifest.author || '').trim()) errors.push('extension.json 缺少 author');
    if (!String(manifest.license || '').trim()) errors.push('extension.json 缺少 license');
    if (!Number.isInteger(Number(manifest.api)) || Number(manifest.api) < 1) errors.push(`extension.json api 须为正整数：${manifest.api}`);

    const rawMod = String(manifest.module || '').trim();
    if (!rawMod) {
      errors.push('extension.json 缺少必填字段 module（请填 daily / behavior / channels / ops，未归类填 "ops"）');
    } else {
      modNorm = normalizeExtensionModule(rawMod);
      if (!isKnownConsoleModule(rawMod)) {
        warnings.push(`module="${rawMod}" 不在主分类中，运行时自动归入「${modNorm.moduleLabel} (${modNorm.module})」`);
      }
    }

    if (manifest.capsuleId !== undefined) {
      const capId = String(manifest.capsuleId || '').trim();
      if (!capId || !/^[a-z0-9][a-z0-9-]{1,63}$/i.test(capId)) {
        errors.push(`extension.json capsuleId 无效：${manifest.capsuleId}`);
      }
    }
    if (manifest.capsuleLabel !== undefined && !String(manifest.capsuleLabel || '').trim()) {
      errors.push('extension.json 的 capsuleLabel 不能为空字符串');
    }

    if (!Array.isArray(manifest.capabilities)) {
      errors.push('extension.json 缺少 capabilities 数组（无敏感权限请写 []）');
    } else {
      for (const cap of manifest.capabilities) {
        const clean = String(cap || '').trim();
        if (!Object.hasOwn(EXTENSION_CAPABILITIES, clean)) errors.push(`未知能力声明：${clean}`);
        else if (!declaredCaps.includes(clean)) declaredCaps.push(clean);
      }
    }

    const FORBIDDEN_EXTERNAL_MCP = new Set(['dsh', 'console']);
    const MCP_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,48}$/i;
    if (manifest.externalMcp !== undefined) {
      if (!Array.isArray(manifest.externalMcp)) {
        errors.push('extension.json 的 externalMcp 必须是字符串数组');
      } else {
        const cleanServers = manifest.externalMcp.map((s) => String(s || '').trim()).filter(Boolean);
        if (cleanServers.length > 0 && !declaredCaps.includes('external-mcp')) {
          errors.push('extension.json 声明了 externalMcp，但 capabilities 未包含 "external-mcp"');
        }
        for (const srv of cleanServers) {
          if (!MCP_NAME_RE.test(srv) || FORBIDDEN_EXTERNAL_MCP.has(srv.toLowerCase())) {
            errors.push(`extension.json 的 externalMcp 服务名无效或受保护: "${srv}"`);
          }
        }
      }
    }
    if (declaredCaps.includes('external-mcp') && (!Array.isArray(manifest.externalMcp) || manifest.externalMcp.length === 0)) {
      errors.push('extension.json 声明了 capabilities: "external-mcp"，但未列出允许的 externalMcp 服务名');
    }
  }

  const declaredSet = new Set(declaredCaps);
  for (const file of collectCodeFiles(extDir)) {
    const rel = path.relative(extDir, file).replace(/\\/g, '/');
    const source = fs.readFileSync(file, 'utf8');
    const nonEmpty = source.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const maxLine = nonEmpty.reduce((m, l) => Math.max(m, l.length), 0);
    const avgLine = nonEmpty.length ? source.length / nonEmpty.length : 0;
    if (maxLine > 2000 || (nonEmpty.length > 5 && avgLine > 400)) {
      errors.push(`${rel} 疑似混淆或单行压缩代码，审核要求可读源码`);
    }
    for (const rule of CAPABILITY_RULES) {
      if (rule.patterns.some((re) => re.test(source)) && !declaredSet.has(rule.cap)) {
        errors.push(`${rel} ${rule.hint}，但 extension.json 未声明 capabilities: "${rule.cap}"`);
      }
    }
  }

  if (entryName && errors.length === 0) {
    try {
      const imported = await import(`${pathToFileURL(path.join(extDir, entryName)).href}?check=${Date.now()}`);
      const def = imported?.default;
      if (!def || typeof def !== 'object') errors.push(`${entryName} 未 export default 有效对象`);
      else {
        if (def.id && manifest?.id && def.id !== manifest.id) errors.push(`${entryName} id 与 extension.json 不一致`);
        if (def.version && manifest?.version && def.version !== manifest.version) errors.push(`${entryName} version 与 extension.json 不一致`);
      }
    } catch (err) {
      errors.push(`试加载 ${entryName} 失败：${err?.message || err}`);
    }
  }

  return {
    id: manifest?.id || dirName,
    name: manifest?.name || dirName,
    version: manifest?.version || '-',
    dir: extDir,
    module: modNorm.module,
    moduleLabel: modNorm.moduleLabel,
    capabilities: declaredCaps,
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

export async function checkAllExtensions(targetDir = path.join(ROOT, 'extensions')) {
  const resolved = path.resolve(targetDir);
  if (!fs.existsSync(resolved)) throw new Error(`目录不存在：${resolved}`);
  const dirs = fs.existsSync(path.join(resolved, 'extension.json'))
    ? [resolved]
    : fs.readdirSync(resolved, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_'))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((e) => path.join(resolved, e.name));
  const results = [];
  for (const d of dirs) results.push(await checkExtensionDir(d));
  return results;
}

function buildSummaryMarkdown(results) {
  const lines = [
    '### 🧩 插件市场 PR 规范与安全审查报告',
    '',
    `> 控制台四大模块：${CONSOLE_MODULES.map((m) => `\`${m.id}\`(${m.label})`).join('、')}；未归类功能默认归入 \`ops\`(管理与运维)。`,
    '',
    '| 插件 ID | 名称 | 版本 | 归属模块 | 声明能力 | 检查结果 |',
    '|---|---|---|---|---|---|',
  ];
  for (const r of results) {
    const caps = r.capabilities.length ? r.capabilities.map((c) => `\`${c}\``).join(', ') : '无特殊能力';
    const status = r.ok ? '✅ 通过' : `❌ 失败：${r.errors.join('；')}`;
    lines.push(`| \`${r.id}\` | ${r.name} | \`${r.version}\` | ${r.moduleLabel} (\`${r.module}\`) | ${caps} | ${status} |`);
  }
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let targetDir = path.join(ROOT, 'extensions');
  let summaryFile = '';
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--dir' && args[i + 1]) targetDir = path.resolve(args[++i]);
    else if (args[i] === '--summary-md' && args[i + 1]) summaryFile = path.resolve(args[++i]);
  }
  const results = await checkAllExtensions(targetDir);
  if (summaryFile) {
    fs.mkdirSync(path.dirname(summaryFile), { recursive: true });
    fs.writeFileSync(summaryFile, buildSummaryMarkdown(results), 'utf8');
  }
  let failed = 0;
  for (const r of results) {
    if (r.ok) console.log(`✓ ${r.id}@${r.version} -> [${r.module}] ${r.moduleLabel}`);
    else {
      failed += 1;
      console.error(`✗ ${r.id}: ${r.errors.join('; ')}`);
    }
    for (const w of r.warnings) console.warn(`  ! ${w}`);
  }
  if (!results.length || failed > 0) process.exit(1);
}
