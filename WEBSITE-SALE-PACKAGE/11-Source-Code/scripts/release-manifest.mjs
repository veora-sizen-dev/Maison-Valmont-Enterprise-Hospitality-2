/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUTPUT_PATH = path.join(ROOT, 'release-manifest.json');

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const METADATA = fs.existsSync(path.join(ROOT, 'metadata.json'))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, 'metadata.json'), 'utf8'))
  : {};

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  '.ip-backup',
  '.playwright-cli',
  'dist',
  '.aistudio',
  '.secrets',
  '.backups',
  'private',
  'WEBSITE-SALE-PACKAGE',
]);

function isExcludedRelative(rel) {
  const norm = rel.replaceAll('\\', '/');
  if (
    norm === 'release-manifest.json' ||
    norm === 'bun.lock' ||
    norm === 'package-lock.json' ||
    norm === 'next-env.d.ts' ||
    norm === 'tsconfig.tsbuildinfo' ||
    norm === 'firebase-applet-config.json'
  ) {
    return true;
  }
  if (norm.startsWith('commercial/records/') && !norm.endsWith('.gitkeep')) return true;
  if (norm.startsWith('commercial/certificates/') && !norm.endsWith('.gitkeep')) return true;
  if (norm.endsWith('.private.json') || norm.includes('.secret.')) return true;
  if (/^\.env(?!\.example$)/.test(path.basename(norm))) return true;
  if (/\.(pem|key|p12)$/i.test(norm) || norm.includes('service-account')) return true;
  return false;
}

function collectFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(abs));
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
      if (!isExcludedRelative(rel)) {
        results.push({ abs, rel });
      }
    }
  }
  return results;
}

export function generateReleaseManifest() {
  const entries = collectFiles(ROOT).sort((a, b) => a.rel.localeCompare(b.rel));
  let totalBytes = 0;

  const files = entries.map(({ abs, rel }) => {
    const buffer = fs.readFileSync(abs);
    totalBytes += buffer.length;
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    return {
      path: rel,
      bytes: buffer.length,
      sha256,
    };
  });

  const manifest = {
    schemaVersion: '1.0.0',
    productName: METADATA.name || 'Maison Valmont — Enterprise Hospitality Platform',
    version: PKG.version || '2.0.0',
    license: PKG.license || 'SEE LICENSE IN LICENSE',
    permissibleUsePolicy: PKG.permissibleUsePolicy || 'legal/permissible-use.json',
    algorithm: 'sha256',
    generatedAtUtc: new Date().toISOString(),
    totalFiles: files.length,
    totalBytes,
    excludedSensitivePatterns: [
      '.env*',
      'firebase-applet-config.json',
      '*.pem',
      '*.key',
      '*.p12',
      '*service-account*',
      'commercial/records/*',
      'commercial/certificates/*',
    ],
    files,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

const manifest = generateReleaseManifest();
console.log(
  `Generated release-manifest.json covering ${manifest.totalFiles} source/package file(s) (${manifest.totalBytes} bytes).`
);
