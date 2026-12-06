/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PACKAGE_DIR = path.join(ROOT, 'WEBSITE-SALE-PACKAGE');
const SOURCE_OUT_DIR = path.join(PACKAGE_DIR, '11-Source-Code');

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  '.ip-backup',
  '.playwright-cli',
  '.backups',
  '.secrets',
  '.aistudio',
  'dist',
  'private',
  'WEBSITE-SALE-PACKAGE',
]);

function isExcludedSourceRel(rel) {
  const norm = rel.replaceAll('\\', '/');
  const base = path.basename(norm);
  if (
    norm === 'release-manifest.json' ||
    norm === 'next-env.d.ts' ||
    norm === 'tsconfig.tsbuildinfo' ||
    norm === 'firebase-applet-config.json' ||
    norm === 'SALE_READINESS.md'
  ) {
    return true;
  }
  if (/^\.env(?!\.example$)/.test(base)) return true;
  if (/\.(pem|key|p12)$/i.test(base) || norm.includes('service-account')) return true;
  if (norm.startsWith('commercial/records/') && !norm.endsWith('.gitkeep')) return true;
  if (norm.startsWith('commercial/certificates/') && !norm.endsWith('.gitkeep')) return true;
  return false;
}

function copyFilteredSource(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const srcAbs = path.join(srcDir, entry.name);
    const dstAbs = path.join(dstDir, entry.name);
    const rel = path.relative(ROOT, srcAbs).replaceAll('\\', '/');

    if (entry.isDirectory()) {
      copyFilteredSource(srcAbs, dstAbs);
    } else if (entry.isFile()) {
      if (isExcludedSourceRel(rel)) continue;
      fs.copyFileSync(srcAbs, dstAbs);
    }
  }
}

function collectPackageFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = path.relative(PACKAGE_DIR, abs).replaceAll('\\', '/');
    if (entry.isDirectory()) {
      out.push(...collectPackageFiles(abs));
    } else if (entry.isFile()) {
      if (rel === 'SHA256SUMS.txt' || rel === 'RELEASE_MANIFEST.json') continue;
      out.push({ abs, rel });
    }
  }
  return out;
}

fs.rmSync(SOURCE_OUT_DIR, { recursive: true, force: true });
copyFilteredSource(ROOT, SOURCE_OUT_DIR);

// Write sanitized placeholder Firebase applet config into packaged source mirror
const exampleCfg = path.join(ROOT, 'firebase-applet-config.example.json');
if (fs.existsSync(exampleCfg)) {
  fs.copyFileSync(exampleCfg, path.join(SOURCE_OUT_DIR, 'firebase-applet-config.json'));
}

const pkgFiles = collectPackageFiles(PACKAGE_DIR).sort((a, b) => a.rel.localeCompare(b.rel));
let totalBytes = 0;
const manifestFiles = [];
const shaLines = [];

for (const { abs, rel } of pkgFiles) {
  const buf = fs.readFileSync(abs);
  totalBytes += buf.length;
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  manifestFiles.push({ path: rel, bytes: buf.length, sha256 });
  shaLines.push(`${sha256}  ${rel}`);
}

fs.writeFileSync(path.join(PACKAGE_DIR, 'SHA256SUMS.txt'), shaLines.join('\n') + '\n', 'utf8');
fs.writeFileSync(
  path.join(PACKAGE_DIR, 'RELEASE_MANIFEST.json'),
  JSON.stringify(
    {
      productName: 'Maison Valmont — Enterprise Hospitality Platform',
      version: '2.0.0',
      readinessStatus: 'Ready-to-Launch',
      generatedAtUtc: new Date().toISOString(),
      sanitizedCredentials: true,
      totalFiles: manifestFiles.length,
      totalBytes,
      checksumFile: 'SHA256SUMS.txt',
      files: manifestFiles,
    },
    null,
    2
  ) + '\n',
  'utf8'
);

console.log(`Synced WEBSITE-SALE-PACKAGE (${manifestFiles.length} files, ${totalBytes} bytes).`);
