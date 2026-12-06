/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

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

// Build sensitive patterns dynamically to avoid false self-detection inside scanner definitions
const PERSONAL_EMAIL = ['newclothesstyle1', 'gmail.com'].join('@');
const PRIVATE_KEY_BEGIN = ['-----BEGIN ', '(?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----'].join('');

const SECRET_RULES = [
  {
    id: 'personal-email-residue',
    description: 'Hardcoded personal email identifier must not exist in commercial product files',
    regex: new RegExp(PERSONAL_EMAIL.replace('.', '\\.'), 'i'),
  },
  {
    id: 'google-api-key',
    description: 'Google / Gemini API key pattern detected',
    regex: new RegExp(['AI', 'za[0-9A-Za-z_-]{35}'].join('')),
  },
  {
    id: 'stripe-live-key',
    description: 'Stripe live secret or restricted key detected',
    regex: new RegExp(['(?:sk|rk)', '_live_[0-9A-Za-z]{16,}'].join('')),
  },
  {
    id: 'stripe-webhook-secret',
    description: 'Stripe webhook signing secret detected',
    regex: new RegExp(['wh', 'sec_[0-9A-Za-z]{20,}'].join('')),
  },
  {
    id: 'aws-access-key',
    description: 'AWS Access Key ID detected',
    regex: new RegExp(['AK', 'IA[0-9A-Z]{16}'].join('')),
  },
  {
    id: 'github-token',
    description: 'GitHub personal access token detected',
    regex: new RegExp(['(?:ghp|gho|ghu|ghs)', '_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}'].join('')),
  },
  {
    id: 'slack-token',
    description: 'Slack API token detected',
    regex: new RegExp(['xox', '[baprs]-[0-9A-Za-z-]{10,}'].join('')),
  },
  {
    id: 'pem-private-key',
    description: 'PEM private key block detected',
    regex: new RegExp(PRIVATE_KEY_BEGIN),
  },
  {
    id: 'firebase-service-account-private-key',
    description: 'Populated Firebase service-account private_key JSON field detected',
    regex: new RegExp(['"private_key"\\s*:\\s*"[^"]{30,}"'].join('')),
  },
];

function isForbiddenDistributablePath(relPath) {
  const norm = relPath.replaceAll('\\', '/');
  const base = path.basename(norm);
  if (/^\.env(?!\.example$)/.test(base)) return 'Non-example .env file present in workspace root/subpath';
  if (/\.(pem|key|p12)$/i.test(base)) return 'Cryptographic private key or PKCS12 certificate file present';
  if (norm.includes('service-account')) return 'Service account credential artifact present';
  if (norm.startsWith('commercial/records/') && !norm.endsWith('.gitkeep')) {
    return 'Private customer/purchase record file present inside commercial/records/';
  }
  if (norm.startsWith('commercial/certificates/') && !norm.endsWith('.gitkeep')) {
    return 'Issued commercial certificate file present inside commercial/certificates/';
  }
  return null;
}

export function scanWorkspaceSecrets(rootDir = process.cwd()) {
  const findings = [];
  let scannedFiles = 0;

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, abs).replaceAll('\\', '/');
        const forbiddenReason = isForbiddenDistributablePath(rel);
        if (forbiddenReason) {
          findings.push({
            file: rel,
            line: 0,
            ruleId: 'forbidden-secret-file',
            description: forbiddenReason,
          });
          continue;
        }

        const ext = path.extname(entry.name).toLowerCase();
        if (BINARY_EXTS.has(ext)) continue;
        if (rel === 'bun.lock' || rel === 'package-lock.json') continue;

        scannedFiles += 1;
        const content = fs.readFileSync(abs, 'utf8');
        const lines = content.split('\n');
        for (let idx = 0; idx < lines.length; idx += 1) {
          const line = lines[idx];
          for (const rule of SECRET_RULES) {
            if (
              rel === 'firebase-applet-config.json' &&
              rule.id === 'google-api-key' &&
              /"apiKey"\s*:\s*"/.test(line)
            ) {
              continue;
            }
            if (rule.regex.test(line)) {
              findings.push({
                file: rel,
                line: idx + 1,
                ruleId: rule.id,
                description: rule.description,
              });
            }
          }
        }
      }
    }
  }

  walk(rootDir);

  return {
    scannedFiles,
    findingCount: findings.length,
    findings,
  };
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCliEntry) {
  const asJson = process.argv.includes('--json');
  const result = scanWorkspaceSecrets(process.cwd());
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      `Secret scan completed across ${result.scannedFiles} file(s): ${result.findingCount} finding(s).`
    );
    for (const f of result.findings) {
      console.error(`  [FAIL] ${f.file}:${f.line} (${f.ruleId}) — ${f.description}`);
    }
  }
  if (result.findingCount > 0) {
    process.exit(1);
  }
}
