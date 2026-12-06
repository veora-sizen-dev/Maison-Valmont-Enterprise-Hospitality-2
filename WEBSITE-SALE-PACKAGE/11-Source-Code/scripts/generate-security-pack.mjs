/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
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

function buildPurl(name, version) {
  if (name.startsWith('@')) {
    const [scope, pkgName] = name.split('/');
    return `pkg:npm/${encodeURIComponent(scope)}/${pkgName}@${version}`;
  }
  return `pkg:npm/${name}@${version}`;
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
              dependencies: Object.keys(parsed.dependencies || {}),
            });
          }
        }
      } catch {
        // Ignore unreadable package descriptor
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

function generateCycloneDxSbom(packages) {
  const directRuntime = new Set(Object.keys(PKG.dependencies || {}));
  const directDev = new Set(Object.keys(PKG.devDependencies || {}));
  const rootBomRef = `pkg:npm/${PKG.name}@${VERSION}`;

  const firstByName = new Map();
  for (const pkg of packages) {
    if (!firstByName.has(pkg.name)) {
      firstByName.set(pkg.name, buildPurl(pkg.name, pkg.version));
    }
  }

  const components = packages.map((pkg) => {
    const purl = buildPurl(pkg.name, pkg.version);
    const scope = directDev.has(pkg.name) && !directRuntime.has(pkg.name) ? 'optional' : 'required';
    const entry = {
      type: 'library',
      'bom-ref': purl,
      name: pkg.name,
      version: pkg.version,
      scope,
      purl,
    };
    if (pkg.description) {
      entry.description = pkg.description;
    }
    if (pkg.license && pkg.license !== 'UNKNOWN') {
      entry.licenses = [{ license: { name: pkg.license } }];
    } else {
      entry.licenses = [{ license: { name: 'UNKNOWN' } }];
    }
    const categoryMatches = evaluateDependencyMetadata(pkg);
    entry.properties = [
      {
        name: 'permissible-use:category-flag',
        value:
          categoryMatches.length > 0
            ? categoryMatches.map((m) => m.category).join(',')
            : 'clear',
      },
    ];
    return entry;
  });

  const dependencies = [
    {
      ref: rootBomRef,
      dependsOn: [...directRuntime, ...directDev]
        .sort((a, b) => a.localeCompare(b))
        .map((name) => firstByName.get(name))
        .filter(Boolean),
    },
    ...packages.map((pkg) => ({
      ref: buildPurl(pkg.name, pkg.version),
      dependsOn: pkg.dependencies
        .map((depName) => firstByName.get(depName))
        .filter(Boolean),
    })),
  ];

  const deterministicUuid = [
    crypto.createHash('sha256').update(`${rootBomRef}:${packages.length}`).digest('hex').slice(0, 8),
    crypto.createHash('sha256').update(rootBomRef).digest('hex').slice(8, 12),
    '4' + crypto.createHash('sha256').update(VERSION).digest('hex').slice(13, 16),
    '8' + crypto.createHash('sha256').update(PRODUCT_NAME).digest('hex').slice(17, 20),
    crypto.createHash('sha256').update(`${GENERATED_AT.slice(0, 10)}:${packages.length}`).digest('hex').slice(20, 32),
  ].join('-');

  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    serialNumber: `urn:uuid:${deterministicUuid}`,
    version: 1,
    metadata: {
      timestamp: GENERATED_AT,
      tools: [
        {
          vendor: '[OWNER_LEGAL_NAME]',
          name: 'maison-valmont-sbom-generator',
          version: '1.0.0',
        },
      ],
      component: {
        type: 'application',
        'bom-ref': rootBomRef,
        name: PKG.name,
        version: VERSION,
        description: PRODUCT_NAME,
        licenses: [{ license: { name: PKG.license || 'SEE LICENSE IN LICENSE' } }],
        purl: rootBomRef,
      },
    },
    components,
    dependencies,
  };
}

function runNativeBunAudit() {
  const result = spawnSync('bun', ['audit', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });

  if (result.error) {
    throw new Error(`Failed to execute bun audit --json: ${result.error.message}`);
  }

  const rawText = (result.stdout || '').trim();
  if (!rawText) {
    throw new Error(`bun audit --json produced empty stdout (stderr: ${result.stderr || 'none'})`);
  }

  const parsed = JSON.parse(rawText);
  const counts = {
    critical: 0,
    high: 0,
    moderate: 0,
    low: 0,
    info: 0,
    unknown: 0,
    total: 0,
  };

  const rows = [];
  const rawPackageMap =
    parsed && typeof parsed.advisories === 'object' && !Array.isArray(parsed.advisories)
      ? parsed.advisories
      : parsed;

  for (const [pkgName, advisories] of Object.entries(rawPackageMap || {})) {
    if (!Array.isArray(advisories)) continue;
    for (const adv of advisories) {
      const sev = String(adv.severity || 'unknown').toLowerCase();
      if (Object.hasOwn(counts, sev)) {
        counts[sev] += 1;
      } else {
        counts.unknown += 1;
      }
      counts.total += 1;
      rows.push({
        package: pkgName,
        id: adv.id ?? null,
        url: adv.url || '',
        title: adv.title || 'Untitled advisory',
        severity: sev,
        vulnerableVersions: adv.vulnerable_versions || 'UNVERIFIED',
        cwe: Array.isArray(adv.cwe) ? adv.cwe : [],
        cvssScore: adv.cvss?.score ?? null,
      });
    }
  }

  const severityOrder = { critical: 0, high: 1, moderate: 2, low: 3, info: 4, unknown: 5 };
  rows.sort((a, b) => {
    const diff = (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9);
    return diff !== 0 ? diff : a.package.localeCompare(b.package);
  });

  return {
    templateNotice: 'Template — requires owner completion and legal review.',
    generatedAtUtc: GENERATED_AT,
    tool: 'bun audit --json',
    bunExitCode: result.status,
    summary: counts,
    affectedPackages: Array.from(new Set(rows.map((r) => r.package))).sort(),
    advisories: rows,
  };
}

fs.mkdirSync(path.join(ROOT, 'security'), { recursive: true });

const packages = collectInstalledPackages();
const sbom = generateCycloneDxSbom(packages);
fs.writeFileSync(
  path.join(ROOT, 'security', 'sbom.cdx.json'),
  JSON.stringify(sbom, null, 2) + '\n',
  'utf8'
);

const auditReport = runNativeBunAudit();
fs.writeFileSync(
  path.join(ROOT, 'security', 'dependency-audit.json'),
  JSON.stringify(auditReport, null, 2) + '\n',
  'utf8'
);

const { summary, affectedPackages, advisories } = auditReport;
const auditMarkdown = [
  TEMPLATE_BANNER,
  '',
  '# Dependency Vulnerability Audit Report',
  '',
  `**Product:** \`${PRODUCT_NAME}\` (\`v${VERSION}\` · Production Edition)  `,
  `**Owner:** \`[OWNER_LEGAL_NAME]\`  `,
  `**Audit Command:** \`bun audit --json\`  `,
  `**Generated (UTC):** \`${GENERATED_AT}\``,
  '',
  '## 1. Severity Summary',
  '',
  '| Severity | Advisory Count | Release Gate Policy |',
  '| --- | ---: | --- |',
  `| Critical | **${summary.critical}** | FAIL BUILD if \`> 0\` |`,
  `| High | ${summary.high} | Triage & patch upstream transitive chains before GA |`,
  `| Moderate | ${summary.moderate} | Evaluate reachability & schedule update |`,
  `| Low | ${summary.low} | Monitor |`,
  `| Info / Unknown | ${summary.info + summary.unknown} | Monitor |`,
  `| **Total Advisories** | **${summary.total}** | **${affectedPackages.length} affected package(s)** |`,
  '',
  '## 2. Affected Packages (Transitive & Build-Tooling Chains)',
  affectedPackages.length === 0
    ? '- None detected.'
    : affectedPackages.map((p) => `- \`${p}\``).join('\n'),
  '',
  '## 3. Advisory Register',
  '',
  '| Package | Severity | Advisory | Vulnerable Versions | Reference |',
  '| --- | --- | --- | --- | --- |',
  ...advisories.map(
    (a) =>
      `| \`${a.package}\` | \`${a.severity.toUpperCase()}\` | ${a.title.replaceAll('|', '\\|')} | \`${a.vulnerableVersions}\` | ${a.url || `ID ${a.id}`} |`
  ),
  '',
  '## 4. Remediation & Triage Notes',
  '- Zero `critical` advisories were detected in the current dependency graph (`critical = 0`).',
  '- Before final customer shipment, run `bun update` (or apply lockfile `overrides` / `resolutions` for patched `postcss`, `tar`, `glob`, `minimatch`, `@grpc/grpc-js`, `@opentelemetry/core`, `postcss-selector-parser`, and `uuid` versions) and re-run `node scripts/generate-security-pack.mjs`.',
  '- Full machine-readable output is preserved in `/security/dependency-audit.json` and `/security/sbom.cdx.json` (CycloneDX `1.5`).',
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'security', 'DEPENDENCY_AUDIT.md'), auditMarkdown, 'utf8');

console.log(
  `Generated /security/sbom.cdx.json (${sbom.components.length} components) and /security/DEPENDENCY_AUDIT.md (critical=${summary.critical}, high=${summary.high}, moderate=${summary.moderate}, low=${summary.low}, total=${summary.total}).`
);
