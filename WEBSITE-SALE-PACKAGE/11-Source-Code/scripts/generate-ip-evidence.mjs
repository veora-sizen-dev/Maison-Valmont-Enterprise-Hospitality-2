/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateDependencyMetadata } from './scan-permissible-use.mjs';

const ROOT = process.cwd();
const GENERATED_AT = new Date().toISOString();
const TEMPLATE_BANNER = '> **Status:** Template — requires owner completion and legal review.';

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const METADATA = fs.existsSync(path.join(ROOT, 'metadata.json'))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, 'metadata.json'), 'utf8'))
  : {};

const PRODUCT_NAME = METADATA.name || 'Maison Valmont — Enterprise Hospitality Platform';
const VERSION = PKG.version || '2.0.0';
const EDITION = 'Production Edition';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  '.ip-backup',
  '.playwright-cli',
  'dist',
  '.aistudio',
  '.secrets',
  'private',
]);

function isExcludedRelative(rel) {
  const norm = rel.replaceAll('\\', '/');
  if (norm === 'ip-evidence/SHA256SUMS.txt' || norm === 'ip-evidence/release-manifest.json') return true;
  if (norm === 'bun.lock' || norm === 'package-lock.json' || norm === 'next-env.d.ts') return true;
  if (norm.startsWith('commercial/records/') && !norm.endsWith('.gitkeep')) return true;
  if (norm.startsWith('commercial/certificates/') && !norm.endsWith('.gitkeep')) return true;
  if (norm.endsWith('.private.json') || norm.includes('.secret.')) return true;
  if (/^\.env(?!\.example$)/.test(path.basename(norm))) return true;
  if (/\.(pem|key|p12)$/i.test(norm) || norm.includes('service-account')) return true;
  if (norm.startsWith('evidence/') && norm.endsWith('.sig')) return true;
  return false;
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(abs));
    } else if (entry.isFile()) {
      const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
      if (!isExcludedRelative(rel)) {
        out.push(abs);
      }
    }
  }
  return out;
}

function normalizeLicense(pkgJson) {
  if (typeof pkgJson.license === 'string' && pkgJson.license.trim()) {
    return pkgJson.license.trim();
  }
  if (pkgJson.license && typeof pkgJson.license.type === 'string') {
    return pkgJson.license.type.trim();
  }
  if (Array.isArray(pkgJson.licenses) && pkgJson.licenses.length > 0) {
    return pkgJson.licenses
      .map((l) => (typeof l === 'string' ? l : l?.type || 'UNKNOWN'))
      .join(' OR ');
  }
  return 'UNKNOWN';
}

function collectInstalledPackages() {
  const found = new Map();

  function scanNodeModules(nmDir) {
    if (!fs.existsSync(nmDir)) return;
    for (const entry of fs.readdirSync(nmDir, { withFileTypes: true })) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (entry.name.startsWith('.')) continue;

      if (entry.name.startsWith('@')) {
        const scopeDir = path.join(nmDir, entry.name);
        for (const scoped of fs.readdirSync(scopeDir, { withFileTypes: true })) {
          if (!scoped.isDirectory() && !scoped.isSymbolicLink()) continue;
          readPkg(path.join(scopeDir, scoped.name));
        }
      } else {
        readPkg(path.join(nmDir, entry.name));
      }
    }
  }

  function readPkg(pkgDir) {
    const pkgFile = path.join(pkgDir, 'package.json');
    if (fs.existsSync(pkgFile)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
        if (parsed.name && parsed.version) {
          const key = `${parsed.name}@${parsed.version}`;
          if (!found.has(key)) {
            found.set(key, {
              name: parsed.name,
              version: parsed.version,
              license: normalizeLicense(parsed),
              description: typeof parsed.description === 'string' ? parsed.description : '',
              homepage:
                typeof parsed.homepage === 'string'
                  ? parsed.homepage
                  : typeof parsed.repository === 'string'
                    ? parsed.repository
                    : parsed.repository?.url || 'UNVERIFIED',
            });
          }
        }
      } catch {
        // Skip unreadable package.json
      }
    }
    const nestedNm = path.join(pkgDir, 'node_modules');
    if (fs.existsSync(nestedNm)) {
      scanNodeModules(nestedNm);
    }
  }

  scanNodeModules(path.join(ROOT, 'node_modules'));
  return Array.from(found.values()).sort((a, b) =>
    a.name === b.name ? a.version.localeCompare(b.version) : a.name.localeCompare(b.name)
  );
}

function readDirectDependencyRows(sectionMap, installedList) {
  const byName = new Map();
  for (const pkg of installedList) {
    if (!byName.has(pkg.name)) {
      byName.set(pkg.name, pkg);
    }
  }
  return Object.entries(sectionMap || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, declaredRange]) => {
      const installed = byName.get(name);
      return {
        name,
        declaredRange,
        installedVersion: installed?.version || 'UNVERIFIED',
        license: installed?.license || 'UNKNOWN',
        source: installed?.homepage || 'UNVERIFIED',
      };
    });
}

function getGitProvenance() {
  const hasGit = fs.existsSync(path.join(ROOT, '.git'));
  if (!hasGit) {
    return {
      present: false,
      headCommit: 'UNVERIFIED_NO_GIT_REPOSITORY',
      firstCommit: 'UNVERIFIED_NO_GIT_REPOSITORY',
      logOutput: [
        'UNVERIFIED: No .git repository directory was present in this workspace snapshot.',
        'Git commit history could not be extracted locally.',
        'Owner Action: Initialize Git (`git init && git add . && git commit -m "Release v2.0.0" && git tag -s v2.0.0`)',
        'and re-run `node scripts/generate-ip-evidence.mjs` before tagging the commercial release.',
      ].join('\n'),
    };
  }
  try {
    const headCommit = execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
    const firstCommit = execSync('git log --reverse --format="%H %aI %an <%ae>" -n 1', {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    const logOutput = execSync('git log --stat --decorate --date=iso-strict -n 200', {
      cwd: ROOT,
      encoding: 'utf8',
    });
    return { present: true, headCommit, firstCommit, logOutput };
  } catch (err) {
    return {
      present: false,
      headCommit: 'UNVERIFIED_GIT_ERROR',
      firstCommit: 'UNVERIFIED_GIT_ERROR',
      logOutput: `UNVERIFIED: Failed to query git history (${err instanceof Error ? err.message : 'unknown error'}).`,
    };
  }
}

fs.mkdirSync(path.join(ROOT, 'legal'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'ip-evidence'), { recursive: true });

// 1. Sync Permissible-Use policySha256, then scan installed packages & Layer 1 Third-Party Notices
let permissibleUsePolicySha256 = null;
const permissiblePolicyMdPath = path.join(ROOT, 'legal', 'PERMISSIBLE_USE_POLICY.md');
const permissiblePolicyJsonPath = path.join(ROOT, 'legal', 'permissible-use.json');
if (fs.existsSync(permissiblePolicyMdPath) && fs.existsSync(permissiblePolicyJsonPath)) {
  permissibleUsePolicySha256 = crypto
    .createHash('sha256')
    .update(fs.readFileSync(permissiblePolicyMdPath))
    .digest('hex');
  const policyJson = JSON.parse(fs.readFileSync(permissiblePolicyJsonPath, 'utf8'));
  if (policyJson.policySha256 !== permissibleUsePolicySha256) {
    policyJson.policySha256 = permissibleUsePolicySha256;
    fs.writeFileSync(permissiblePolicyJsonPath, JSON.stringify(policyJson, null, 2) + '\n', 'utf8');
  }
}

const installedPackages = collectInstalledPackages();
const directDeps = readDirectDependencyRows(PKG.dependencies, installedPackages);
const directDevDeps = readDirectDependencyRows(PKG.devDependencies, installedPackages);

const flaggedTransitive = installedPackages.filter((p) =>
  /(GPL|AGPL|SSPL|CC-BY-NC|UNKNOWN)/i.test(p.license)
);

const prohibitedCategoryDeps = [];
for (const pkg of installedPackages) {
  const flags = evaluateDependencyMetadata(pkg);
  if (flags.length > 0) {
    prohibitedCategoryDeps.push({
      name: pkg.name,
      version: pkg.version,
      categories: flags.map((f) => `${f.category} (${f.match})`),
    });
  }
}

const licenseCounts = new Map();
for (const pkg of installedPackages) {
  licenseCounts.set(pkg.license, (licenseCounts.get(pkg.license) || 0) + 1);
}

const thirdPartyNotices = [
  TEMPLATE_BANNER,
  '',
  '# Third-Party Notices & Attributions',
  '',
  `**Product:** \`${PRODUCT_NAME}\` (\`v${VERSION}\` · \`${EDITION}\`)  `,
  `**Owner:** \`[OWNER_LEGAL_NAME]\`  `,
  `**Compliance Contact:** \`[CONTACT_EMAIL]\`  `,
  `**Generated (UTC):** \`${GENERATED_AT}\`  `,
  `**Total Installed Packages Scanned (\`node_modules\`):** \`${installedPackages.length}\``,
  '',
  '## 1. Direct Runtime Dependencies (`package.json` → `dependencies`)',
  '| Package | Declared Range | Installed Version | License | Source |',
  '| --- | --- | --- | --- | --- |',
  ...directDeps.map(
    (d) => `| \`${d.name}\` | \`${d.declaredRange}\` | \`${d.installedVersion}\` | \`${d.license}\` | ${d.source} |`
  ),
  '',
  '## 2. Direct Development Dependencies (`package.json` → `devDependencies`)',
  '| Package | Declared Range | Installed Version | License | Source |',
  '| --- | --- | --- | --- | --- |',
  ...directDevDeps.map(
    (d) => `| \`${d.name}\` | \`${d.declaredRange}\` | \`${d.installedVersion}\` | \`${d.license}\` | ${d.source} |`
  ),
  '',
  '## 3. Transitive License Distribution (`node_modules`)',
  '| License Expression | Package Count |',
  '| --- | ---: |',
  ...Array.from(licenseCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([lic, cnt]) => `| \`${lic}\` | ${cnt} |`),
  '',
  '## 4. Weak-Copyleft, Copyleft & Unknown License Disclosures',
  flaggedTransitive.length === 0
    ? '- None detected.'
    : flaggedTransitive
        .map(
          (p) =>
            `- **\`${p.name}@${p.version}\`** — License: \`${p.license}\` (${
              /LGPL/i.test(p.license)
                ? 'Optional dynamically loaded/runtime native addon; review dynamic-linking compliance under LGPL before static bundling'
                : 'Requires manual legal inspection'
            })`
        )
        .join('\n'),
  '',
  '## 5. Typography & External Webfonts',
  '- `Cormorant Garamond` (Google Fonts stylesheet in `app/layout.tsx`) — Declared upstream license: `SIL Open Font License 1.1` (`OFL-1.1`); local binary hash: `UNVERIFIED` (loaded remotely from Google Fonts CDN).',
  '- `Plus Jakarta Sans` (Google Fonts stylesheet in `app/layout.tsx`) — Declared upstream license: `SIL Open Font License 1.1` (`OFL-1.1`); local binary hash: `UNVERIFIED`.',
  '- `JetBrains Mono` (Google Fonts stylesheet in `app/layout.tsx`) — Declared upstream license: `SIL Open Font License 1.1` (`OFL-1.1`); local binary hash: `UNVERIFIED`.',
  '',
  '## 6. Permissible-Use Category Dependency Audit (`legal/permissible-use.json`)',
  prohibitedCategoryDeps.length === 0
    ? `- Checked **${installedPackages.length}** installed \`node_modules\` package descriptors against all 8 prohibited-use categories: **0 packages flagged**.`
    : prohibitedCategoryDeps
        .map((d) => `- **\`${d.name}@${d.version}\`** — Flagged categories: ${d.categories.join(', ')}`)
        .join('\n'),
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'legal', 'THIRD_PARTY_NOTICES.md'), thirdPartyNotices, 'utf8');

// 2. Git History & Creation Record
const gitInfo = getGitProvenance();
fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'GIT_HISTORY.log'), gitInfo.logOutput + '\n', 'utf8');

// Collect file hashes (first pass for all files before SHA256SUMS/release-manifest)
const preEvidenceFiles = walkFiles(ROOT).sort((a, b) => a.localeCompare(b));
const preEntries = preEvidenceFiles.map((abs) => {
  const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
  const buf = fs.readFileSync(abs);
  const stat = fs.statSync(abs);
  return {
    path: rel,
    bytes: stat.size,
    mtimeUtc: stat.mtime.toISOString(),
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
});

const sortedDates = preEntries.map((e) => e.mtimeUtc).sort();
const earliestMtime = sortedDates[0] || GENERATED_AT;
const latestMtime = sortedDates[sortedDates.length - 1] || GENERATED_AT;

const creationRecord = [
  TEMPLATE_BANNER,
  '',
  '# Software Creation Record',
  '',
  `- **Product Name:** \`${PRODUCT_NAME}\``,
  `- **Version / Edition:** \`${VERSION}\` / \`${EDITION}\``,
  `- **Owner / Claimant:** \`[OWNER_LEGAL_NAME]\``,
  `- **Jurisdiction:** \`[JURISDICTION]\``,
  `- **Copyright Year:** \`[YEAR]\``,
  `- **Contact:** \`[CONTACT_EMAIL]\``,
  `- **Recorded Timestamp (UTC):** \`${GENERATED_AT}\``,
  `- **Git Repository Present:** \`${gitInfo.present ? 'YES' : 'NO (UNVERIFIED)'}\``,
  `- **Git HEAD Commit:** \`${gitInfo.headCommit}\``,
  `- **Git Earliest Commit:** \`${gitInfo.firstCommit}\``,
  `- **Filesystem Earliest Modification Timestamp (UTC):** \`${earliestMtime}\``,
  `- **Filesystem Latest Modification Timestamp (UTC):** \`${latestMtime}\``,
  `- **Node.js Runtime:** \`${process.version}\``,
  '',
  '## Authorship Verification Notes',
  gitInfo.present
    ? 'Commit history was exported directly from `.git` into `/ip-evidence/GIT_HISTORY.log`.'
    : 'No `.git` directory existed when this record was generated; creation date provenance from version control is marked `UNVERIFIED`. Commit this tree to an access-controlled Git repository and attach an RFC 3161 or GPG signature prior to distribution or copyright registration.',
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'CREATION_RECORD.md'), creationRecord, 'utf8');

// 3. Asset Provenance
const publicFiles = preEntries.filter((e) => e.path.startsWith('public/'));
const assetProvenance = [
  TEMPLATE_BANNER,
  '',
  '# Asset Provenance Ledger',
  '',
  `**Product:** \`${PRODUCT_NAME}\` (\`v${VERSION}\` · \`${EDITION}\`)  `,
  `**Generated (UTC):** \`${GENERATED_AT}\``,
  '',
  '## 1. Local Static Media, Icons & Service Worker (`public/`)',
  '| Asset Path | Size (Bytes) | SHA-256 | Source / Origin | License / Status |',
  '| --- | ---: | --- | --- | --- |',
  ...publicFiles.map((f) => {
    const isCode = f.path.endsWith('.js');
    const origin = isCode
      ? 'Repository source (`public/sw.js`)'
      : 'UNVERIFIED (local binary in workspace snapshot; attach design/studio/AI prompt documentation)';
    const lic = isCode ? 'Proprietary (`SEE LICENSE IN LICENSE`)' : 'UNVERIFIED — Claimed Proprietary pending owner invoice/record';
    return `| \`${f.path}\` | ${f.bytes} | \`${f.sha256}\` | ${origin} | ${lic} |`;
  }),
  '',
  '## 2. Fonts & Typography (`app/layout.tsx`)',
  '| Family | Source | License | Integrity Status |',
  '| --- | --- | --- | --- |',
  '| Cormorant Garamond (500, 600, 700) | `https://fonts.googleapis.com` stylesheet | `SIL Open Font License 1.1` | Remote CDN (local binary `UNVERIFIED`) |',
  '| Plus Jakarta Sans (400, 500, 600, 700) | `https://fonts.googleapis.com` stylesheet | `SIL Open Font License 1.1` | Remote CDN (local binary `UNVERIFIED`) |',
  '| JetBrains Mono (400, 500) | `https://fonts.googleapis.com` stylesheet | `SIL Open Font License 1.1` | Remote CDN (local binary `UNVERIFIED`) |',
  '',
  '## 3. Iconography & Direct Libraries',
  '| Component | Installed Version | Source | License |',
  '| --- | --- | --- | --- |',
  ...directDeps.map((d) => `| \`${d.name}\` | \`${d.installedVersion}\` | ${d.source} | \`${d.license}\` |`),
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'ASSET_PROVENANCE.md'), assetProvenance, 'utf8');

// 4. AI Provenance
const aiProvenance = [
  TEMPLATE_BANNER,
  '',
  '# AI-Assisted Development & Media Provenance Disclosure',
  '',
  `**Product:** \`${PRODUCT_NAME}\` (\`v${VERSION}\` · \`${EDITION}\`)  `,
  `**Owner:** \`[OWNER_LEGAL_NAME]\`  `,
  `**Generated (UTC):** \`${GENERATED_AT}\``,
  '',
  '## 1. Code & Architecture AI-Assistance Disclosure',
  '- **Workspace Provenance Indicators:** Repository metadata (`metadata.json`) declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` and `package.json` includes `@google/genai`, consistent with development/hardening inside Google AI Studio Build.',
  '- **Scope Flagged as AI-Assisted:** Core scaffolding, UI modules (`app/`, `features/`, `widgets/`), DAL adapters (`shared/`), security hardening (`firestore.rules`), and compliance pack documentation/scripts were generated or modified with AI coding assistance and human prompts.',
  '- **Human Authorship & Registration Caution:** Under copyright frameworks in multiple jurisdictions (including the U.S. Copyright Office), strictly autonomous AI outputs without sufficient human creative authorship or curation may be non-registrable unless human selection, coordination, arrangement, and creative edits are documented. `[OWNER_LEGAL_NAME]` must review and disclose AI-assisted portions accurately with IP counsel prior to registration.',
  '',
  '## 2. Visual Media & Binary Assets (`public/images/`, `public/pwa-*.png`, `public/icon.svg`)',
  '- **Creation Method:** `UNVERIFIED` (local files exist in repository without embedded EXIF/XMP C2PA or prompt logs).',
  '- **Owner Action Required:** Verify whether each image in `public/images/` was commissioned photography, stock-licensed media, or AI-generated imagery; replace or document receipts before filing IP registrations.',
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'AI_PROVENANCE.md'), aiProvenance, 'utf8');

// 5. Re-walk including newly written ip-evidence/*.md & legal/THIRD_PARTY_NOTICES.md for IP Inventory, SHA256SUMS, and release-manifest.json
const allDistributable = walkFiles(ROOT).sort((a, b) => a.localeCompare(b));
const finalEntries = allDistributable.map((abs) => {
  const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
  const buf = fs.readFileSync(abs);
  const stat = fs.statSync(abs);
  return {
    path: rel,
    bytes: stat.size,
    mtimeUtc: stat.mtime.toISOString(),
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
});

const categoryCounts = new Map();
for (const entry of finalEntries) {
  const top = entry.path.includes('/') ? entry.path.split('/')[0] : '(root)';
  categoryCounts.set(top, (categoryCounts.get(top) || 0) + 1);
}

const ipInventory = [
  TEMPLATE_BANNER,
  '',
  '# Intellectual Property Inventory',
  '',
  `**Product:** \`${PRODUCT_NAME}\` (\`v${VERSION}\` · \`${EDITION}\`)  `,
  `**Owner:** \`[OWNER_LEGAL_NAME]\`  `,
  `**Distributable Files Inventoried:** \`${finalEntries.length}\`  `,
  `**Generated (UTC):** \`${GENERATED_AT}\``,
  '',
  '## 1. Directory & Asset Summary',
  '| Layer / Directory | File Count | Classification |',
  '| --- | ---: | --- |',
  ...Array.from(categoryCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dir, count]) => `| \`${dir}\` | ${count} | Owner-authored / compliance deliverable (verify assets flagged UNVERIFIED) |`),
  '',
  '## 2. Excluded Private & Secret Paths (Never Distributed)',
  '- `.env*` (except `.env.example`), `.secrets/`, `private/`, `*.pem`, `*.key`, `*.p12`, `*service-account*`',
  '- `commercial/records/*` (except `.gitkeep`), `commercial/certificates/*`, `*.private.json`',
  '- `.ip-backup/`, `.next/`, `node_modules/`, `.git/`, `evidence/*.sig`',
  '',
  '## 3. Complete File Register',
  '| Path | Size (Bytes) | SHA-256 |',
  '| --- | ---: | --- |',
  ...finalEntries.map((e) => `| \`${e.path}\` | ${e.bytes} | \`${e.sha256}\` |`),
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'IP_INVENTORY.md'), ipInventory, 'utf8');

// Final pass to include updated IP_INVENTORY.md hash cleanly in SHA256SUMS & release-manifest.json
const releaseFiles = walkFiles(ROOT).sort((a, b) => a.localeCompare(b));
const releaseEntries = releaseFiles.map((abs) => {
  const rel = path.relative(ROOT, abs).replaceAll('\\', '/');
  const buf = fs.readFileSync(abs);
  const stat = fs.statSync(abs);
  return {
    path: rel,
    bytes: stat.size,
    mtimeUtc: stat.mtime.toISOString(),
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
});

const sha256SumsContent =
  releaseEntries.map((e) => `${e.sha256}  ${e.path}`).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'ip-evidence', 'SHA256SUMS.txt'), sha256SumsContent, 'utf8');

const aggregateSha256 = crypto
  .createHash('sha256')
  .update(releaseEntries.map((e) => `${e.path}:${e.sha256}`).join('\n'))
  .digest('hex');

const releaseManifest = {
  templateNotice: 'Template — requires owner completion and legal review.',
  schemaVersion: '1.0.0',
  releaseId: `maison-valmont-v${VERSION}-${aggregateSha256.slice(0, 12)}`,
  productId: 'maison-valmont-hospitality-saas',
  productName: PRODUCT_NAME,
  version: VERSION,
  edition: EDITION,
  permissibleUsePolicy: 'legal/permissible-use.json',
  permissibleUsePolicySha256,
  owner: '[OWNER_LEGAL_NAME]',
  contactEmail: '[CONTACT_EMAIL]',
  jurisdiction: '[JURISDICTION]',
  scholarlyReference: '[SCHOLARLY_REFERENCE]',
  copyrightYear: '[YEAR]',
  generatedAtUtc: GENERATED_AT,
  gitCommit: gitInfo.headCommit,
  fileCount: releaseEntries.length,
  aggregateSha256,
  excludedPaths: [
    '.git/**',
    'node_modules/**',
    '.next/**',
    '.ip-backup/**',
    '.env*',
    '!.env.example',
    'commercial/records/**',
    'commercial/certificates/**',
    '**/*.private.json',
    '**/*.pem',
    '**/*.key',
    '**/*.p12',
    '*service-account*',
  ],
  signature: {
    status: 'UNSIGNED_READY',
    note: 'Sign ip-evidence/release-manifest.json and ip-evidence/SHA256SUMS.txt offline with owner GPG or Sigstore Cosign key before commercial distribution.',
    gpgCommand: 'gpg --armor --detach-sign ip-evidence/release-manifest.json',
    cosignCommand: 'cosign sign-blob --output-signature ip-evidence/release-manifest.json.sig ip-evidence/release-manifest.json',
    publicKeyFingerprint: '[OWNER_SIGNING_KEY_FINGERPRINT]',
  },
  files: releaseEntries,
};

fs.writeFileSync(
  path.join(ROOT, 'ip-evidence', 'release-manifest.json'),
  JSON.stringify(releaseManifest, null, 2) + '\n',
  'utf8'
);

console.log(
  `Generated /legal/THIRD_PARTY_NOTICES.md (${installedPackages.length} packages) and /ip-evidence/* (${releaseEntries.length} files, aggregate SHA-256: ${aggregateSha256}).`
);
