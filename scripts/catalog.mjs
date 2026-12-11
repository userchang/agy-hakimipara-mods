#!/usr/bin/env node
/**
 * 打包并生成 dist/index.json（供 registry 分支发布使用）(scripts/catalog.mjs)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeCapabilities, normalizeExtensionModule } from '../lib/modules-spec.mjs';
import { packAllExtensions } from './pack.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_ASSETS_BASE = 'https://github.com/userchang/agy-hakimipara-mods/releases/download/';

export async function buildCatalog({
  srcDir = path.join(ROOT, 'extensions'),
  packagesDir = path.join(ROOT, 'dist', 'packages'),
  indexFile = path.join(ROOT, 'dist', 'index.json'),
  assetsBase = DEFAULT_ASSETS_BASE,
} = {}) {
  const packed = await packAllExtensions({ srcDir, outDir: packagesDir });
  const packedMap = new Map(packed.map((p) => [p.id, p]));

  let prevRevoked = [];
  const rootRevokedFile = path.join(ROOT, 'revoked.json');
  if (fs.existsSync(rootRevokedFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(rootRevokedFile, 'utf8').replace(/^\uFEFF/, ''));
      if (Array.isArray(parsed)) prevRevoked = parsed;
    } catch {}
  }

  const modules = [];
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!ent.isDirectory() || ent.name.startsWith('.') || ent.name.startsWith('_')) continue;
    const manifestPath = path.join(srcDir, ent.name, 'extension.json');
    if (!fs.existsSync(manifestPath)) continue;
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
    const pkgInfo = packedMap.get(m.id);
    if (!pkgInfo) continue;

    const sha256 = crypto.createHash('sha256').update(fs.readFileSync(pkgInfo.zipPath)).digest('hex');
    const modNorm = normalizeExtensionModule(m.module);
    const tag = `${m.id}-v${m.version}`;

    const caps = normalizeCapabilities(m.capabilities);
    const externalMcp = caps.includes('external-mcp') && Array.isArray(m.externalMcp)
      ? m.externalMcp.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
      : [];

    modules.push({
      id: m.id,
      name: m.name,
      version: m.version,
      description: m.description,
      module: modNorm.module,
      ...(m.capsuleId ? { capsuleId: String(m.capsuleId).trim() } : {}),
      ...(m.capsuleLabel ? { capsuleLabel: String(m.capsuleLabel).trim() } : {}),
      tags: Array.isArray(m.tags) ? m.tags.slice(0, 10) : [],
      author: m.author,
      license: m.license || 'MIT',
      homepage: String(m.homepage || `https://github.com/userchang/agy-hakimipara-mods/tree/main/extensions/${m.id}`),
      api: Number(m.api ?? 1) || 1,
      minPluginVersion: String(m.minPluginVersion || '3.1.5'),
      requires: Array.isArray(m.requires) ? m.requires : [],
      capabilities: caps,
      ...(externalMcp.length ? { externalMcp } : {}),
      path: `${tag}/${pkgInfo.zipName}`,
      sha256,
      sizeBytes: pkgInfo.sizeBytes,
      publishedAt: new Date().toISOString().slice(0, 10),
    });
  }

  const catalog = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    assetsBase,
    modules,
    revoked: prevRevoked,
  };
  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  fs.writeFileSync(indexFile, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  return catalog;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let assetsBase = DEFAULT_ASSETS_BASE;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--assets-base' && args[i + 1]) assetsBase = args[++i];
  }
  const catalog = await buildCatalog({ assetsBase });
  console.log(`✓ 已生成索引 (${catalog.modules.length} 个插件) -> dist/index.json`);
}
