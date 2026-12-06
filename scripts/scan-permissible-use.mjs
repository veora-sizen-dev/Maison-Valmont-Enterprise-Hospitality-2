/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_IGNORED_DIRS = new Set([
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

const BINARY_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp4',
  '.webm',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
]);

export const PROHIBITED_CATEGORY_RULES = [
  {
    category: 'gambling_chance',
    label: 'Gambling & Games of Chance',
    regex: /\b(casino|sportsbook|online\s*betting|gambling|slot\s*machine|roulette|blackjack|poker\s*room|lottery\s*draw|wager(?:ing)?)\b/i,
  },
  {
    category: 'intoxicants_drugs',
    label: 'Intoxicants & Illicit Drugs',
    regex: /\b(cocaine|heroin|methamphetamine|ecstasy|marijuana|cannabis\s*dispensary|wine\s*pairing|sommelier|champagne|cocktail\s*lounge|vodka|whisky|whiskey|bourbon|liquor\s*store|brewery|vineyard|cabernet|merlot|bordeaux|alcohol(?:ic)?)\b/i,
  },
  {
    category: 'pornographic_obscene',
    label: 'Pornographic or Obscene Content',
    regex: /\b(pornograph\w*|nsfw|adult\s*webcam|escort\s*service|strip\s*club|erotic\s*content|explicit\s*xxx)\b/i,
  },
  {
    category: 'riba_speculative',
    label: 'Interest-Based (Riba) Lending & Speculative Schemes',
    regex: /\b(payday\s*loan|usury|riba\s*lending|apr\s*financing|interest[- ]bearing\s*loan|ponzi|pyramid\s*scheme|binary\s*options)\b/i,
  },
  {
    category: 'fraud_scams',
    label: 'Fraud, Deception & Scams',
    regex: /\b(phishing\s*kit|carding\s*forum|stolen\s*credit\s*card|fake\s*review\s*generator|scam\s*template)\b/i,
  },
  {
    category: 'hate_violence',
    label: 'Incitement to Hatred or Violence',
    regex: /\b(hate\s*speech\s*generator|terrorist\s*propaganda|violent\s*extremism|incite\s*violence)\b/i,
  },
  {
    category: 'privacy_rights_violation',
    label: 'Violation of Privacy or Others Rights',
    regex: /\b(stalkerware|keylogger|doxxing\s*tool|credential\s*harvester|sell\s*user\s*pii)\b/i,
  },
  {
    category: 'prohibited_goods_trade',
    label: 'Trade in Prohibited Goods or Services',
    regex: /\b(pork\s*belly|prosciutto|jamon|bacon|pepperoni|illegal\s*weapons|firearms\s*marketplace|counterfeit\s*goods)\b/i,
  },
];

export function loadAllowlist(rootDir) {
  const allowPath = path.join(rootDir, 'legal', 'permissible-use-allowlist.json');
  if (!fs.existsSync(allowPath)) {
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(allowPath, 'utf8'));
  return Array.isArray(parsed.rules) ? parsed.rules : [];
}

function isAllowlisted(relPath, category, allowRules) {
  const norm = relPath.replaceAll('\\', '/');
  for (const rule of allowRules) {
    const pathMatches =
      (rule.pathExact && rule.pathExact === norm) ||
      (rule.pathPrefix && norm.startsWith(rule.pathPrefix));
    if (!pathMatches) continue;
    const cats = Array.isArray(rule.categories) ? rule.categories : [];
    if (cats.includes('*') || cats.includes(category)) {
      return rule;
    }
  }
  return null;
}

function classifyScope(relPath) {
  if (relPath === 'package.json' || relPath.startsWith('node_modules/')) return 'dependencies';
  if (relPath.startsWith('public/')) return 'assets';
  if (
    relPath.endsWith('.config.ts') ||
    relPath.endsWith('.config.mjs') ||
    relPath.startsWith('shared/config/') ||
    relPath === 'metadata.json' ||
    relPath === '.env.example' ||
    relPath === 'firebase-blueprint.json' ||
    relPath === 'firestore.rules'
  ) {
    return 'configuration';
  }
  if (relPath.endsWith('.md') || relPath.endsWith('.json') || relPath.endsWith('.sql') || relPath.endsWith('.yaml')) {
    return 'content';
  }
  return 'source';
}

export function evaluateDependencyMetadata(pkg) {
  const haystack = `${pkg.name || ''} ${pkg.description || ''}`;
  const matches = [];
  for (const rule of PROHIBITED_CATEGORY_RULES) {
    const m = haystack.match(rule.regex);
    if (m) {
      matches.push({
        category: rule.category,
        label: rule.label,
        match: m[0],
      });
    }
  }
  return matches;
}

export function scanPermissibleUse(rootDir = process.cwd(), options = {}) {
  const strict = Boolean(options.strict);
  const scanDependencies = options.scanDependencies !== false;
  const allowRules = strict ? [] : loadAllowlist(rootDir);

  const findings = [];
  const allowlisted = [];
  let scannedFiles = 0;
  let scannedDependencies = 0;

  function scanText(relPath, content, scopeOverride) {
    const scope = scopeOverride || classifyScope(relPath);
    const lines = content.split('\n');
    for (let idx = 0; idx < lines.length; idx += 1) {
      const line = lines[idx];
      for (const rule of PROHIBITED_CATEGORY_RULES) {
        const match = line.match(rule.regex);
        if (!match) continue;
        const allowRule = isAllowlisted(relPath, rule.category, allowRules);
        const record = {
          scope,
          file: relPath,
          line: idx + 1,
          category: rule.category,
          label: rule.label,
          match: match[0],
          excerpt: line.trim().slice(0, 140),
        };
        if (allowRule) {
          allowlisted.push({
            ...record,
            allowlistReason: allowRule.reason,
            reviewedStatus: allowRule.reviewedStatus || 'reviewed',
          });
        } else {
          findings.push(record);
        }
      }
    }
  }

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (DEFAULT_IGNORED_DIRS.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, abs).replaceAll('\\', '/');
        if (rel === 'bun.lock' || rel === 'package-lock.json') continue;

        // Inspect asset filenames regardless of binary extension
        if (rel.startsWith('public/')) {
          scanText(rel, path.basename(rel), 'assets');
        }

        const ext = path.extname(entry.name).toLowerCase();
        if (BINARY_EXTS.has(ext)) continue;

        scannedFiles += 1;
        const content = fs.readFileSync(abs, 'utf8');
        scanText(rel, content);
      }
    }
  }

  walk(rootDir);

  if (scanDependencies) {
    const nmRoot = path.join(rootDir, 'node_modules');
    if (fs.existsSync(nmRoot)) {
      const seen = new Set();
      const walkNm = (nmDir) => {
        for (const entry of fs.readdirSync(nmDir, { withFileTypes: true })) {
          if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
          if (entry.name.startsWith('.')) continue;
          if (entry.name.startsWith('@')) {
            const scopeDir = path.join(nmDir, entry.name);
            for (const scoped of fs.readdirSync(scopeDir, { withFileTypes: true })) {
              if (!scoped.isDirectory() && !scoped.isSymbolicLink()) continue;
              inspectPkg(path.join(scopeDir, scoped.name));
            }
          } else {
            inspectPkg(path.join(nmDir, entry.name));
          }
        }
      };

      const inspectPkg = (pkgDir) => {
        const pkgFile = path.join(pkgDir, 'package.json');
        if (fs.existsSync(pkgFile)) {
          try {
            const parsed = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
            const key = `${parsed.name}@${parsed.version}`;
            if (parsed.name && !seen.has(key)) {
              seen.add(key);
              scannedDependencies += 1;
              const depMatches = evaluateDependencyMetadata(parsed);
              for (const m of depMatches) {
                const relPkg = `node_modules/${parsed.name}/package.json`;
                const allowRule = isAllowlisted(relPkg, m.category, allowRules);
                const record = {
                  scope: 'dependencies',
                  file: relPkg,
                  line: 1,
                  category: m.category,
                  label: m.label,
                  match: m.match,
                  package: key,
                };
                if (allowRule) {
                  allowlisted.push({
                    ...record,
                    allowlistReason: allowRule.reason,
                    reviewedStatus: allowRule.reviewedStatus || 'reviewed',
                  });
                } else {
                  findings.push(record);
                }
              }
            }
          } catch {
            // Skip unreadable dependency metadata
          }
        }
        const nested = path.join(pkgDir, 'node_modules');
        if (fs.existsSync(nested)) walkNm(nested);
      };

      walkNm(nmRoot);
    }
  }

  return {
    templateNotice: 'Template — requires scholarly and legal review.',
    scannedAtUtc: new Date().toISOString(),
    strict,
    scannedFiles,
    scannedDependencies,
    findingCount: findings.length,
    allowlistedCount: allowlisted.length,
    findings,
    allowlisted,
  };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const strict = process.argv.includes('--strict');
  const asJson = process.argv.includes('--json');
  const report = scanPermissibleUse(process.cwd(), { strict });

  const securityDir = path.join(process.cwd(), 'security');
  if (fs.existsSync(securityDir)) {
    fs.writeFileSync(
      path.join(securityDir, 'permissible-use-scan.json'),
      JSON.stringify(report, null, 2) + '\n',
      'utf8'
    );
  }

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `Permissible-use compliance scan across ${report.scannedFiles} file(s) & ${report.scannedDependencies} package(s): ${report.findingCount} unallowlisted finding(s), ${report.allowlistedCount} reviewed allowlisted match(es).`
    );
    for (const f of report.findings) {
      console.error(`  [FAIL] [${f.scope}] ${f.file}:${f.line} (${f.category}) -> "${f.match}"`);
    }
  }

  if (report.findingCount > 0) {
    process.exit(1);
  }
}
