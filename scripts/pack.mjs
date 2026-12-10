#!/usr/bin/env node
/**
 * 打包全部通过校验的扩展到 dist/packages/<id>-v<version>.zip (scripts/pack.mjs)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createZipBuffer } from '../lib/zip.mjs';
import { checkAllExtensions } from './check.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SKIP_NAMES = new Set(['node_modules', '.git', '.hakimi-cache', '.trash', '.hakimi-source.json']);

function collectPackFiles(rootDir, curDir = rootDir, entries = []) {
  for (const ent of fs.readdirSync(curDir, { withFileTypes: true })) {
    if (SKIP_NAMES.has(ent.name) || ent.name.startsWith('.')) continue;
    const full = path.join(curDir, ent.name);
    if (ent.isDirectory()) collectPackFiles(rootDir, full, entries);
    else if (ent.isFile()) entries.push([path.relative(rootDir, full).replace(/\\/g, '/'), fs.readFileSync(full)]);
  }
  return entries;
}

export async function packAllExtensions({
  srcDir = path.join(ROOT, 'extensions'),
  outDir = path.join(ROOT, 'dist', 'packages'),
} = {}) {
  const checked = await checkAllExtensions(srcDir);
  const failed = checked.filter((r) => !r.ok);
  if (failed.length) {
    throw new Error(`打包中止：${failed.map((f) => `${f.id}(${f.errors.join(', ')})`).join('; ')}`);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const packed = [];
  for (const item of checked) {
    const zipBuf = createZipBuffer(collectPackFiles(item.dir));
    const zipName = `${item.id}-v${item.version}.zip`;
    const zipPath = path.join(outDir, zipName);
    fs.writeFileSync(zipPath, zipBuf);
    packed.push({
      id: item.id,
      name: item.name,
      version: item.version,
      zipName,
      zipPath,
      sha256: crypto.createHash('sha256').update(zipBuf).digest('hex'),
      sizeBytes: zipBuf.length,
    });
  }
  return packed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const packed = await packAllExtensions();
  for (const p of packed) {
    console.log(`✓ ${p.zipName} (${p.sizeBytes} bytes, sha256=${p.sha256.slice(0, 12)}...)`);
  }
}
