/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const GENERATED_AT = new Date().toISOString();

const EXCLUDED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  '.ip-backup',
  '.playwright-cli',
  'dist',
  '.aistudio',
]);

const EXCLUDED_FILES = new Set([
  'EVIDENCE_LOG.md',
  'evidence-manifest.json',
  'bun.lock',
  'package-lock.json',
  'next-env.d.ts',
]);

function walkProject(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkProject(abs));
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
      if (EXCLUDED_FILES.has(rel)) continue;
      if (/\.(pem|key|p12)$/i.test(entry.name) || rel.includes('service-account')) continue;
      files.push(abs);
    }
  }
  return files;
}

const allFiles = walkProject(ROOT).sort((a, b) => a.localeCompare(b));
const entries = allFiles.map((abs) => {
  const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
  const buf = fs.readFileSync(abs);
  const stat = fs.statSync(abs);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return {
    path: rel,
    bytes: stat.size,
    mtimeUtc: stat.mtime.toISOString(),
    sha256,
  };
});

const aggregateInput = entries.map((e) => `${e.path}:${e.sha256}`).join('\n');
const rootDigest = crypto.createHash('sha256').update(aggregateInput).digest('hex');

const manifest = {
  productName: '[PRODUCT_NAME]',
  owner: '[OWNER_LEGAL_NAME]',
  copyrightYear: '[YEAR]',
  contactEmail: '[CONTACT_EMAIL]',
  jurisdiction: '[JURISDICTION]',
  generatedAtUtc: GENERATED_AT,
  fileCount: entries.length,
  aggregateSha256: rootDigest,
  entries,
};

fs.writeFileSync(path.join(ROOT, 'evidence-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const lines = [
  '# Authorship & Integrity Evidence Log',
  '',
  `- **Product:** \`[PRODUCT_NAME]\` (Maison Valmont — Enterprise Hospitality SaaS Platform v2.0.0)`,
  `- **Owner:** \`[OWNER_LEGAL_NAME]\``,
  `- **Copyright Year:** \`[YEAR]\``,
  `- **License:** Proprietary Commercial (\`SEE LICENSE IN LICENSE\`)`,
  `- **Generated (UTC):** \`${GENERATED_AT}\``,
  `- **Inventoried Owner-Authored Files:** \`${entries.length}\``,
  `- **Aggregate Repository SHA-256 Digest:** \`${rootDigest}\``,
  '',
  '## Independent Timestamping Verification Workflow',
  '1. Commit this exact `EVIDENCE_LOG.md` and `evidence-manifest.json` to an encrypted private repository (`git tag -s v2.0.0`).',
  '2. Archive the release tarball alongside `evidence-manifest.json` using an RFC 3161 Time-Stamping Authority (TSA) or OpenTimestamps proof (`ots stamp evidence-manifest.json`).',
  '3. Preserve build fingerprint and signed Git commit history prior to submitting copyright deposit materials per `REGISTRATION_GUIDE.md`.',
  '',
  '## File SHA-256 Inventory',
  '',
  '| Path | Size (Bytes) | Modified (UTC) | SHA-256 Digest |',
  '| --- | ---: | --- | --- |',
  ...entries.map((e) => `| \`${e.path}\` | ${e.bytes} | \`${e.mtimeUtc}\` | \`${e.sha256}\` |`),
  '',
];

fs.writeFileSync(path.join(ROOT, 'EVIDENCE_LOG.md'), lines.join('\n'), 'utf8');
console.log(`Generated EVIDENCE_LOG.md and evidence-manifest.json for ${entries.length} files (root SHA-256: ${rootDigest}).`);
